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
import { lstat, mkdir, readdir, readFile, realpath, writeFile } from 'node:fs/promises';
import { dirname, join, relative, sep } from 'node:path';
import { promisify } from 'node:util';
import { buildWorkingTreeLexmap, DEFAULT_WORKING_TREE_PARAMS, readCandidateChanges } from '../adapters/lexmap/git-working-tree.js';
import { computeImpact, failureModesFileOf, IMPACT_EXCLUDED_DIRS, impactFileOf, inExcludedDir, touchedModules, type ChangedFile, type FailureModesState, type FindingInput, type HintsInput, type ImpactInput, type TestFactsInput } from '../core/impact.js';
import { isPlainName, notPlainName, OUTPUT_DIR, REVIEWER_EXCLUDED, taskDir } from '../core/layout.js';
import { hunkNeighbors, renderHunkNeighborsSection } from '../core/lexmap/lexmap.js';
import { headerList, headerValue, readHeader } from '../core/record.js';
import { BLANK_START_COMMIT, currentCandidateOfTask, resolveStartCommit, startCommitNotACommit } from './candidate.js';
import { inside, readSourceFacts, readTestFacts } from './depgraph.js';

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

/** An error that means "not there": the only one that may be read as absence (R-T-025-1, change 2). */
const isAbsent = (cause: unknown): boolean => ['ENOENT', 'ENOTDIR'].includes(String((cause as { code?: unknown }).code));

/** What a read found: the text, a confirmed absence, or why it could not be read. */
export type Read = { kind: 'text'; text: string } | { kind: 'absent' } | { kind: 'unreadable'; reason: string };

/**
 * R-T-025-1, change 3: an input is read only through a real path inside the repository and outside the folders a
 * reviewer never receives (`REVIEWER_EXCLUDED`); a link that leaves them is reported, not followed. `within` (a
 * repository folder, DDD-003 D-6) adds one more guard: the real path must also lie in that folder (`level` reads a
 * failure-modes file only inside `process/input/failure-modes/`, LLR-037). Without it the reading is as before.
 */
export async function readInside(realRoot: string, root: string, rel: string, within?: string): Promise<Read> {
  const abs = join(root, rel);
  try { await lstat(abs); } catch (cause) { return isAbsent(cause) ? { kind: 'absent' } : { kind: 'unreadable', reason: firstLine(cause) }; }
  let real: string;
  try { real = await realpath(abs); } catch (cause) { return { kind: 'unreadable', reason: firstLine(cause) }; }
  if (!inside(realRoot, real)) return { kind: 'unreadable', reason: 'it resolves outside the repository; not read' };
  const relReal = relative(realRoot, real).split(sep).join('/');
  if (REVIEWER_EXCLUDED.test(relReal)) return { kind: 'unreadable', reason: `it resolves to ${relReal}, a folder a reviewer never receives; not read` };
  if (within !== undefined && relReal !== within && !relReal.startsWith(`${within}/`)) return { kind: 'unreadable', reason: `it resolves to ${relReal}, outside ${within}/; not read` };
  try { return { kind: 'text', text: await readFile(real, 'utf-8') }; } catch (cause) { return { kind: 'unreadable', reason: firstLine(cause) }; }
}

/** LLR-041: the changed files since `basis`, renames as a deletion and an addition, without the excluded folders. Also the trace's change (LLR-051, DDD-007 D-8). */
export async function changedFiles(root: string, basis: string): Promise<{ kind: 'known'; files: ChangedFile[] } | { kind: 'unknown'; reason: string }> {
  let paths: string[];
  try {
    const tracked = await gitList(root, ['diff', '--name-only', '--no-renames', '-z', basis, '--', '.', ...IMPACT_EXCLUDED_DIRS.map((d) => `:(exclude)${d}`)]);
    const untracked = await gitList(root, ['ls-files', '-z', '--others', '--exclude-standard']);
    paths = [...new Set([...tracked, ...untracked])].filter((p) => !inExcludedDir(p));
  } catch (cause) {
    return { kind: 'unknown', reason: `git could not list the changes: ${firstLine(cause)}` };
  }
  const files: ChangedFile[] = [];
  for (const path of paths) {
    try { await lstat(join(root, path)); files.push({ path, exists: true }); }
    catch (cause) { files.push(isAbsent(cause) ? { path, exists: false } : { path, exists: true, existsUnknown: firstLine(cause) }); }
  }
  return { kind: 'known', files };
}

async function readFindings(realRoot: string, root: string): Promise<{ findings: FindingInput[]; unlisted?: string }> {
  const dir = `${OUTPUT_DIR}/findings`;
  let names: string[];
  try { names = await readdir(join(root, dir)); } catch (cause) { return isAbsent(cause) ? { findings: [] } : { findings: [], unlisted: firstLine(cause) }; }
  const findings: FindingInput[] = [];
  for (const name of names.filter((n) => /^F-.*\.md$/.test(n)).sort()) {
    const path = `${dir}/${name}`;
    const r = await readInside(realRoot, root, path);
    if (r.kind === 'text') findings.push({ path, text: r.text });
    else if (r.kind === 'unreadable') findings.push({ path, unreadable: r.reason });
  }
  return { findings };
}

/**
 * The index for the hints leaves out what a reviewer never receives, `process/verification/` (LLR-043), and the
 * records `run-role` rewrites at each run, the run records and `status.md` of every task (F-033, LLR-043 correction).
 */
const HINTS_INDEX_EXCLUDED = new RegExp(`${REVIEWER_EXCLUDED.source}|^process/verification/|^process/output/tasks/[^/]+/runs/|^process/output/tasks/[^/]+/status\\.md$`);
/** Read every listed file only through a real path inside the repository and outside `HINTS_INDEX_EXCLUDED` (R-T-025-1, change 3). */
const HINTS_READ_PARAMS = { ...DEFAULT_WORKING_TREE_PARAMS, exclude: HINTS_INDEX_EXCLUDED, resolvedWithin: true };

async function hintsOf(root: string, basis: string): Promise<HintsInput> {
  try {
    const built = await buildWorkingTreeLexmap(root, HINTS_READ_PARAMS);
    const changes = await readCandidateChanges(root, basis, HINTS_READ_PARAMS, 0, { excludeDirs: IMPACT_EXCLUDED_DIRS, renames: false });
    return { kind: 'section', text: renderHunkNeighborsSection(hunkNeighbors(built.map, changes), built.map, undefined) };
  } catch (cause) {
    return { kind: 'unavailable', reason: firstLine(cause) };
  }
}

/**
 * Everything `core/impact` needs, read from the repository at `root`. `undefined`: the task has no `status.md` (confirmed
 * absent); a `status.md` that cannot be read gives an unknown impact set with the reason (R-T-025-1, change 2).
 */
export async function gatherImpactInput(root: string, task: string): Promise<ImpactInput | undefined> {
  const statusPath = `${taskDir(task)}/status.md`;
  let statusText: string;
  let statusUnreadable: string | undefined;
  try { statusText = await readFile(join(root, statusPath), 'utf-8'); }
  catch (cause) { if (isAbsent(cause)) return undefined; statusText = ''; statusUnreadable = `${statusPath} could not be read (${firstLine(cause)})`; }
  const notices: string[] = [];
  let taskText: string | undefined;
  try { taskText = await readFile(join(root, taskDir(task), 'task.md'), 'utf-8'); }
  catch (cause) { if (!isAbsent(cause)) notices.push(`${taskDir(task)}/task.md could not be read (${firstLine(cause)}).`); }
  const taskHeader = taskText !== undefined ? readHeader(taskText) : undefined;
  const scope = taskHeader !== undefined && headerValue(taskHeader, 'Files') !== undefined ? headerList(taskHeader, 'Files') : undefined;
  const current = await currentCandidateOfTask(root, task, scope).catch((cause: unknown) => ({ kind: 'failed' as const, reason: firstLine(cause) }));
  const candidate = current.kind === 'known' ? current.candidate : undefined;
  const candidateUnknownReason = current.kind === 'known' ? undefined : current.reason;
  if (current.kind === 'known' && current.treeLine !== undefined) notices.push(current.treeLine);

  const empty: TestFactsInput = { imports: new Map(), texts: new Map(), unreadable: [], syntaxErrors: [] };
  const base = { task, candidate, ...(candidateUnknownReason !== undefined ? { candidateUnknownReason } : {}), findings: [] as FindingInput[], failureModes: new Map<string, FailureModesState>(), tests: empty, hints: { kind: 'unavailable', reason: 'not computed' } as HintsInput };
  if (statusUnreadable !== undefined) return { ...base, baseline: 'an unknown baseline', notices, change: { kind: 'unknown', reason: statusUnreadable }, source: { kind: 'unknown', reason: 'not read' } };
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
  const realRoot = await realpath(root);
  const tests = await readTestFacts(root, source.testFiles);
  const failureModes = new Map<string, FailureModesState>();
  for (const m of touchedModules(change.files)) {
    const file = failureModesFileOf(m);
    if (file === undefined || failureModes.has(file)) continue;
    const r = await readInside(realRoot, root, file);
    failureModes.set(file, r.kind === 'text' ? { kind: 'present' } : r.kind === 'absent' ? { kind: 'absent' } : { kind: 'unreadable', reason: r.reason });
  }
  const f = await readFindings(realRoot, root);
  return { ...base, baseline, notices, change, source, tests, findings: f.findings, ...(f.unlisted !== undefined ? { findingsUnlisted: f.unlisted } : {}), failureModes, hints: await hintsOf(root, basis) };
}

/**
 * R-T-025-1, change 3: the impact file is written only into `process/verification/trace/` of the repository itself.
 * Each folder on the way is created or must be a real folder (not a link), and an existing file there must not be a
 * link; otherwise nothing is written and the reason is returned.
 */
async function writeInsideTrace(root: string, rel: string, text: string): Promise<string | undefined> {
  const parts = dirname(rel).split('/');
  for (let i = 1; i <= parts.length; i += 1) {
    const dir = join(root, ...parts.slice(0, i));
    try {
      const info = await lstat(dir);
      if (info.isSymbolicLink()) return `${parts.slice(0, i).join('/')} is a symbolic link; the impact file is not written through it`;
      if (!info.isDirectory()) return `${parts.slice(0, i).join('/')} is not a folder`;
    } catch (cause) {
      if (!isAbsent(cause)) return `${parts.slice(0, i).join('/')} cannot be inspected (${firstLine(cause)})`;
      await mkdir(dir);
    }
  }
  try {
    if ((await lstat(join(root, rel))).isSymbolicLink()) return `${rel} is a symbolic link; it is not written through`;
  } catch (cause) {
    if (!isAbsent(cause)) return `${rel} cannot be inspected (${firstLine(cause)})`;
  }
  await writeFile(join(root, rel), text, 'utf-8');
  return undefined;
}

/** Computes the impact set of `task` and writes it. `undefined`: the task has no `status.md`. */
export async function writeImpact(root: string, task: string): Promise<{ path: string; text: string; items: number | undefined; refused?: string } | undefined> {
  const input = await gatherImpactInput(root, task);
  if (input === undefined) return undefined;
  const impact = computeImpact(input);
  const path = impactFileOf(task);
  const refused = await writeInsideTrace(root, path, impact.text);
  return { path, text: impact.text, items: impact.items?.length, ...(refused !== undefined ? { refused } : {}) };
}

/**
 * `asdlc impact --task <T>`: write and print. `text` goes to standard output and is the file's bytes exactly
 * (R-T-025-1, change 7); `note` goes to standard error. Exit 2 for a task id that is not a plain name, a task with no
 * record, or a destination the tool refuses to write through; 0 otherwise, unknown included.
 */
export async function runImpact(args: { root: string; task: string }): Promise<{ code: number; text: string; note: string }> {
  if (!isPlainName(args.task)) return { code: 2, text: '', note: `impact: ${notPlainName('task id', args.task)}\n` };
  const w = await writeImpact(args.root, args.task);
  if (w === undefined) return { code: 2, text: '', note: `impact: no task record at ${taskDir(args.task)}/status.md\n` };
  if (w.refused !== undefined) return { code: 2, text: '', note: `impact: nothing written: ${w.refused}\n` };
  return { code: 0, text: w.text, note: `Written to ${w.path}.\n` };
}
