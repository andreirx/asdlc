/**
 * `asdlc impact --task <T>` (LLR-041 … LLR-043; DDD-002): reads the change since the task's start commit, the source
 * and test files' import facts, the open findings, the failure-modes files of the touched modules and the lexmap
 * hints, hands them to `core/impact`, and writes the impact set to `process/verification/trace/<T>-impact.md`.
 * `run-role` calls `writeImpact` when it launches a reviewer (LLR-044). It calls no model and changes no record.
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { execFile } from 'node:child_process';
import { lstat, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { buildWorkingTreeLexmap, DEFAULT_WORKING_TREE_PARAMS, readCandidateChanges } from '../adapters/lexmap/git-working-tree.js';
import { computeImpact, failureModesFileOf, IMPACT_EXCLUDED_DIRS, impactFileOf, inExcludedDir, touchedModules, type ChangedFile, type FailureModesState, type HintsInput, type ImpactInput, type TestFactsInput } from '../core/impact.js';
import { isPlainName, notPlainName, OUTPUT_DIR, REVIEWER_EXCLUDED, taskDir } from '../core/layout.js';
import { hunkNeighbors, renderHunkNeighborsSection } from '../core/lexmap/lexmap.js';
import { headerList, headerValue, readHeader } from '../core/record.js';
import { BLANK_START_COMMIT, currentCandidateOfTask, resolveStartCommit, startCommitNotACommit } from './candidate.js';
import { readSourceFacts, readTestFacts } from './depgraph.js';

const execFileAsync = promisify(execFile);

const firstLine = (cause: unknown): string => {
  const stderr = (cause as { stderr?: unknown }).stderr;
  const message = typeof stderr === 'string' && stderr.trim() !== '' ? stderr : (cause as { message?: unknown }).message;
  return (typeof message === 'string' ? message : String(cause)).split('\n').map((l) => l.trim()).find((l) => l !== '') ?? 'unknown error';
};

async function gitList(root: string, args: readonly string[]): Promise<string[]> {
  const { stdout } = await execFileAsync('git', ['-C', root, '-c', 'core.quotePath=false', ...args], { maxBuffer: 64 * 1024 * 1024, encoding: 'utf-8' });
  return [...new Set(stdout.split('\0').filter((p) => p !== ''))];
}

/** LLR-041: the changed files since `basis`, renames as a deletion and an addition, without the excluded folders. */
async function changedFiles(root: string, basis: string): Promise<{ kind: 'known'; files: ChangedFile[] } | { kind: 'unknown'; reason: string }> {
  let paths: string[];
  try {
    const tracked = await gitList(root, ['diff', '--name-only', '--no-renames', '-z', basis, '--', '.', ...IMPACT_EXCLUDED_DIRS.map((d) => `:(exclude)${d}`)]);
    const untracked = await gitList(root, ['ls-files', '-z', '--others', '--exclude-standard']);
    paths = [...new Set([...tracked, ...untracked])].filter((p) => !inExcludedDir(p));
  } catch (cause) {
    return { kind: 'unknown', reason: `git could not list the changes: ${firstLine(cause)}` };
  }
  const files: ChangedFile[] = [];
  for (const path of paths) files.push({ path, exists: await lstat(join(root, path)).then(() => true, () => false) });
  return { kind: 'known', files };
}

async function readFindings(root: string): Promise<{ path: string; text: string }[]> {
  const dir = `${OUTPUT_DIR}/findings`;
  const names = await readdir(join(root, dir)).catch(() => [] as string[]);
  const out: { path: string; text: string }[] = [];
  for (const name of names.filter((n) => /^F-.*\.md$/.test(n))) {
    const text = await readFile(join(root, dir, name), 'utf-8').catch(() => undefined);
    if (text !== undefined) out.push({ path: `${dir}/${name}`, text });
  }
  return out;
}

/** The index for the hints leaves out what a reviewer never receives, and `process/verification/` (LLR-043). */
const HINTS_INDEX_EXCLUDED = new RegExp(`${REVIEWER_EXCLUDED.source}|^process/verification/`);

async function hintsOf(root: string, basis: string): Promise<HintsInput> {
  try {
    const built = await buildWorkingTreeLexmap(root, { ...DEFAULT_WORKING_TREE_PARAMS, exclude: HINTS_INDEX_EXCLUDED });
    const changes = await readCandidateChanges(root, basis, DEFAULT_WORKING_TREE_PARAMS, 0, { excludeDirs: IMPACT_EXCLUDED_DIRS, renames: false });
    return { kind: 'section', text: renderHunkNeighborsSection(hunkNeighbors(built.map, changes), built.map, undefined) };
  } catch (cause) {
    return { kind: 'unavailable', reason: firstLine(cause) };
  }
}

/** Everything `core/impact` needs, read from the repository at `root`. `undefined`: the task has no `status.md`. */
export async function gatherImpactInput(root: string, task: string): Promise<ImpactInput | undefined> {
  const statusText = await readFile(join(root, taskDir(task), 'status.md'), 'utf-8').catch(() => undefined);
  if (statusText === undefined) return undefined;
  const taskText = await readFile(join(root, taskDir(task), 'task.md'), 'utf-8').catch(() => undefined);
  const taskHeader = taskText !== undefined ? readHeader(taskText) : undefined;
  const scope = taskHeader !== undefined && headerValue(taskHeader, 'Files') !== undefined ? headerList(taskHeader, 'Files') : undefined;
  const current = await currentCandidateOfTask(root, task, scope).catch((cause: unknown) => ({ kind: 'failed' as const, reason: firstLine(cause) }));
  const candidate = current.kind === 'known' ? current.candidate : undefined;
  const candidateUnknownReason = current.kind === 'known' ? undefined : current.reason;
  const notices: string[] = [];
  if (current.kind === 'known' && current.treeLine !== undefined) notices.push(current.treeLine);

  const empty: TestFactsInput = { imports: new Map(), texts: new Map(), unreadable: [], syntaxErrors: [] };
  const base = { task, candidate, ...(candidateUnknownReason !== undefined ? { candidateUnknownReason } : {}), findings: [] as { path: string; text: string }[], failureModes: new Map<string, FailureModesState>(), tests: empty, hints: { kind: 'unavailable', reason: 'not computed' } as HintsInput };
  const start = await resolveStartCommit(root, statusText);
  if (start.kind === 'unreadable') {
    return { ...base, baseline: `the start commit ${start.value}`, notices, change: { kind: 'unknown', reason: startCommitNotACommit(start.value) }, source: { kind: 'unknown', reason: 'not read' } };
  }
  const basis = start.kind === 'commit' ? start.id : 'HEAD';
  const baseline = start.kind === 'commit' ? `the start commit ${start.id}` : 'HEAD (no start commit recorded)';
  if (start.kind === 'none' && start.blank) notices.unshift(`${BLANK_START_COMMIT}: the change is taken against HEAD.`);

  const source = await readSourceFacts(root);
  if (source.kind !== 'read') return { ...base, baseline, notices, change: { kind: 'known', files: [] }, source };
  const change = await changedFiles(root, basis);
  if (change.kind === 'unknown') return { ...base, baseline, notices, change, source };
  const tests = await readTestFacts(root, source.testFiles);
  const failureModes = new Map<string, FailureModesState>();
  for (const m of touchedModules(change.files)) {
    const file = failureModesFileOf(m);
    if (file === undefined || failureModes.has(file)) continue;
    const exists = await lstat(join(root, file)).then(() => true, () => false);
    if (!exists) { failureModes.set(file, { kind: 'absent' }); continue; }
    failureModes.set(file, await readFile(join(root, file), 'utf-8').then(() => ({ kind: 'present' as const }), (cause: unknown) => ({ kind: 'unreadable' as const, reason: firstLine(cause) })));
  }
  return { ...base, baseline, notices, change, source, tests, findings: await readFindings(root), failureModes, hints: await hintsOf(root, basis) };
}

/** Computes the impact set of `task` and writes it. `undefined`: the task has no `status.md`. */
export async function writeImpact(root: string, task: string): Promise<{ path: string; text: string; items: number | undefined } | undefined> {
  const input = await gatherImpactInput(root, task);
  if (input === undefined) return undefined;
  const impact = computeImpact(input);
  const path = impactFileOf(task);
  await mkdir(dirname(join(root, path)), { recursive: true });
  await writeFile(join(root, path), impact.text, 'utf-8');
  return { path, text: impact.text, items: impact.items?.length };
}

/** `asdlc impact --task <T>`: write and print. Exit 2 for a task id that is not a plain name or a task with no record; 0 otherwise. */
export async function runImpact(args: { root: string; task: string }): Promise<{ code: number; text: string }> {
  if (!isPlainName(args.task)) return { code: 2, text: `impact: ${notPlainName('task id', args.task)}\n` };
  const w = await writeImpact(args.root, args.task);
  if (w === undefined) return { code: 2, text: `impact: no task record at ${taskDir(args.task)}/status.md\n` };
  return { code: 0, text: `${w.text}\nWritten to ${w.path}.\n` };
}
