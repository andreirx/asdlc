/**
 * `asdlc gate` and `asdlc trace` (LLR-009 … LLR-013): read a task's files and git, hand the facts to the policy in
 * `core/gate`, print the result and write it under `process/verification/`. They never change a task's state or any
 * record, and they call no model.
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { execFile } from 'node:child_process';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { promisify } from 'node:util';
import { counts, depthLevelOf, enforcedExit, evaluateGate, renderGate, reportEvidencePaths, traceFileOf, type GateFacts, type GateResult, type InputChange, type RecordText } from '../core/gate.js';
import { impactFileOf } from '../core/impact.js';
import { INPUT_DIR, isPlainName, notPlainName, OUTPUT_DIR, REVIEWS_DIR, taskDir, VERIFICATION_DIR } from '../core/layout.js';
import { headerList, headerValue, readHeader } from '../core/record.js';
import { currentCandidateOfTask } from './candidate.js';
import { gatherLevelInput } from './level.js';
import { gatherTraceDepth } from './trace.js';

const execFileAsync = promisify(execFile);

/** A file under `root`, read; `undefined` when it is absent or its path leaves the repository. */
async function readIn(root: string, rel: string): Promise<string | undefined> {
  const abs = resolve(root, rel);
  const r = relative(root, abs);
  if (r === '' || r.startsWith(`..${sep}`) || r === '..' || r.startsWith(sep)) return undefined;
  try { return await readFile(abs, 'utf-8'); } catch { return undefined; }
}

async function existsIn(root: string, rel: string): Promise<boolean> {
  const abs = resolve(root, rel);
  const r = relative(root, abs);
  if (r.startsWith('..') || r.startsWith(sep)) return false;
  return stat(abs).then((s) => s.isFile()).catch(() => false);
}

async function namesIn(root: string, rel: string): Promise<string[]> {
  try { return (await readdir(join(root, rel))).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })); } catch { return []; }
}

/** The records of a folder that `keep` selects, and the selected names whose file could not be read. */
async function readRecords(root: string, rel: string, keep: (name: string) => boolean): Promise<{ read: RecordText[]; unreadable: string[] }> {
  const read: RecordText[] = [];
  const unreadable: string[] = [];
  for (const name of (await namesIn(root, rel)).filter(keep)) {
    const text = await readIn(root, `${rel}/${name}`);
    if (text !== undefined) read.push({ path: `${rel}/${name}`, text });
    else unreadable.push(`${rel}/${name}`);
  }
  return { read, unreadable };
}

async function records(root: string, rel: string, keep: (name: string) => boolean): Promise<RecordText[]> {
  return (await readRecords(root, rel, keep)).read;
}

const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Files under `process/input/` modified, deleted or renamed: by a commit dated inside the window of a run of the task
 * (`Started` … `Ended`, or now when the run has not ended), or in the working tree against `HEAD`. Added files are
 * the human's and are not listed. `undefined` when git cannot answer.
 */
async function inputChanges(root: string, runs: readonly RecordText[], now: string): Promise<InputChange[] | undefined> {
  const git = async (args: string[]): Promise<string> => (await execFileAsync('git', ['-C', root, '-c', 'core.quotePath=false', ...args], { maxBuffer: 64 * 1024 * 1024, encoding: 'utf-8' })).stdout;
  const out: InputChange[] = [];
  const parse = (text: string, how: (sha: string | undefined) => string): void => {
    let sha: string | undefined;
    for (const line of text.split('\n')) {
      if (/^[0-9a-f]{40}$/.test(line)) { sha = line; continue; }
      const m = /^([MDR])\d*\t([^\t]+)(?:\t[^\t]+)?$/.exec(line);
      if (m) out.push({ path: m[2]!, how: `${m[1] === 'M' ? 'modified' : m[1] === 'D' ? 'deleted' : 'renamed'} ${how(sha)}` });
    }
  };
  try {
    for (const run of runs) {
      const h = readHeader(run.text);
      const since = headerValue(h, 'Started');
      if (since === undefined) continue;
      const until = headerValue(h, 'Ended') ?? now;
      parse(await git(['log', `--since=${since}`, `--until=${until}`, '--format=%H', '--name-status', '--diff-filter=MDR', '--', `${INPUT_DIR}/`]),
        (sha) => `by commit ${sha?.slice(0, 7) ?? 'unknown'}, inside the window of ${run.path}`);
    }
    parse(await git(['diff', 'HEAD', '--name-status', '--diff-filter=MD', '--', `${INPUT_DIR}/`]), () => 'in the working tree, against HEAD');
    return out;
  } catch {
    return undefined;
  }
}

/**
 * What the trace needs: task.md, the task's LLRs, the text of each file `Tests` lists (`undefined`: absent), every LLR
 * file read (`llrRecords`) and those that are listed and could not be read (`unreadableLlrs`); the last two serve the
 * B/A trace, which chooses the task's LLRs itself (B-T-027-1 on DDD-007 D-2; R-T-027-1 change 1). At B and A the
 * `Tests` texts are not read here (`atDepth`): `gatherTraceDepth` reads each B/A path once (R-T-027-2 change 2).
 */
async function traceFacts(root: string, task: string, atDepth: boolean): Promise<Pick<GateFacts, 'taskRecord' | 'llrs' | 'unassignedLlrs' | 'tests'> & { llrRecords: RecordText[]; unreadableLlrs: string[] }> {
  const path = `${taskDir(task)}/task.md`;
  const taskText = await readIn(root, path);
  const taskHeader = taskText !== undefined ? readHeader(taskText) : undefined;
  const { read: all, unreadable: unreadableLlrs } = await readRecords(root, `${OUTPUT_DIR}/llr`, (n) => n.endsWith('.md') && n !== 'README.md');
  const llrs = all.filter((r) => headerList(readHeader(r.text), 'Task').includes(task));
  const unassignedLlrs = all.filter((r) => headerValue(readHeader(r.text), 'Task') === undefined);
  const tests = new Map<string, string | undefined>();
  if (!atDepth) for (const p of taskHeader ? headerList(taskHeader, 'Tests') : []) tests.set(p, await readIn(root, p));
  return { taskRecord: taskText !== undefined ? { path, text: taskText } : undefined, llrs, unassignedLlrs, tests, llrRecords: all, unreadableLlrs };
}

/** The facts of one task, read from the repository at `root`. The task id must be a plain name. */
export async function gatherFacts(root: string, task: string, now: string): Promise<GateFacts | undefined> {
  const dir = taskDir(task);
  const statusText = await readIn(root, `${dir}/status.md`);
  if (statusText === undefined) return undefined;
  const { taskRecord, llrs, unassignedLlrs, tests, llrRecords, unreadableLlrs } = await traceFacts(root, task, depthLevelOf(statusText) !== undefined);
  const taskHeader = taskRecord ? readHeader(taskRecord.text) : undefined;

  const filesKnown = taskHeader !== undefined && headerValue(taskHeader, 'Files') !== undefined;
  // LLR-018: the same computation as run-role's: the newest finished builder run's candidate, else the tree's (LLR-017).
  const current = await currentCandidateOfTask(root, task, filesKnown ? headerList(taskHeader, 'Files') : undefined).catch(() => undefined);
  const currentCandidate = current?.kind === 'known' ? current.candidate : undefined;
  const candidateSource = current?.source;
  const candidateUnknownReason = current === undefined ? 'the candidate could not be computed' : current.kind === 'unknown' ? current.reason : undefined;
  const treeLine = current?.kind === 'known' ? current.treeLine : undefined;
  const unreadableStartCommit = current?.unreadableStartCommit;
  const blankStartCommit = current?.tree?.blankStartCommit ?? false;

  const t = esc(task);
  const reviews = await records(root, REVIEWS_DIR, (n) => new RegExp(`^R-${t}-\\d+\\.md$`).test(n));
  const traceVerifications = await records(root, REVIEWS_DIR, (n) => new RegExp(`^V-trace-${t}-\\d+\\.md$`).test(n));
  // R-T-026-1 change 1: a run file that cannot be read is kept as a fact, never dropped.
  const { read: runs, unreadable: unreadableRuns } = await readRecords(root, `${dir}/runs`, (n) => n.endsWith('.md'));
  const reportText = await readIn(root, `${dir}/build-progress.md`);
  const report = reportText !== undefined ? { path: `${dir}/build-progress.md`, text: reportText } : undefined;
  const existingEvidence = new Set<string>();
  for (const p of report ? reportEvidencePaths(report.text, task) : []) if (await existsIn(root, p)) existingEvidence.add(p);

  return {
    task,
    status: { path: `${dir}/status.md`, text: statusText },
    taskRecord,
    llrs, unassignedLlrs, tests, currentCandidate, candidateSource, candidateUnknownReason, treeLine, unreadableStartCommit, blankStartCommit, reviews, traceVerifications, runs, unreadableRuns, report, existingEvidence,
    inputChanges: await inputChanges(root, runs, now),
    decisions: await records(root, `${INPUT_DIR}/decisions`, (n) => n.endsWith('.md') && n !== 'README.md'),
    waivers: await records(root, `${INPUT_DIR}/waivers`, (n) => /^W-.*\.md$/.test(n)),
    level: await gatherLevelInput(root, task),
    assignments: await readIn(root, `${INPUT_DIR}/assignments.md`),
    traceDepth: await gatherTraceDepth(root, statusText, taskRecord?.text, llrRecords, unreadableLlrs),
    impact: await readFile(join(root, impactFileOf(task)), 'utf-8').then(
      (text) => ({ path: impactFileOf(task), text }),
      (cause: { code?: unknown; message?: unknown }) => (['ENOENT', 'ENOTDIR'].includes(String(cause.code)) ? undefined : { path: impactFileOf(task), unreadable: String(cause.message ?? cause).split('\n')[0] ?? 'unknown error' })),
  };
}

export interface ToolOutcome { readonly code: number; readonly text: string; readonly result?: GateResult }

/** `asdlc gate --task <T> [--enforce]`: evaluate, print, write `process/verification/gate/<T>.md`. */
export async function runGate(args: { root: string; task: string; enforce: boolean; now?: () => string }): Promise<ToolOutcome> {
  if (!isPlainName(args.task)) return { code: 2, text: `gate: ${notPlainName('task id', args.task)}\n` };
  const now = (args.now ?? (() => new Date().toISOString()))();
  const facts = await gatherFacts(args.root, args.task, now);
  if (facts === undefined) return { code: 2, text: `gate: no task record at ${taskDir(args.task)}/status.md\n` };
  const result = evaluateGate(facts);
  const text = renderGate(result, now);
  const out = `${VERIFICATION_DIR}/gate/${args.task}.md`;
  await mkdir(join(args.root, VERIFICATION_DIR, 'gate'), { recursive: true });
  await writeFile(join(args.root, out), text, 'utf-8');
  const counted = result.findings.filter(counts).length;
  const tail = `\nWritten to ${out}. ${counted} finding(s) counted (not waived)${args.enforce ? `; --enforce exit ${enforcedExit(result)}` : ''}.\n`;
  return { code: args.enforce ? enforcedExit(result) : 0, text: text + tail, result };
}

/** `asdlc trace --task <T>`: the links at the task's level (LLR-011 at C; LLR-051 at B and A), written to `process/verification/trace/<T>.md`. */
export async function runTrace(args: { root: string; task: string }): Promise<ToolOutcome> {
  if (!isPlainName(args.task)) return { code: 2, text: `trace: ${notPlainName('task id', args.task)}\n` };
  const dir = taskDir(args.task);
  const statusText = await readIn(args.root, `${dir}/status.md`);
  if (statusText === undefined) return { code: 2, text: `trace: no task record at ${dir}/status.md\n` };
  const { llrRecords, unreadableLlrs, ...facts } = await traceFacts(args.root, args.task, depthLevelOf(statusText) !== undefined);
  const traceDepth = await gatherTraceDepth(args.root, statusText, facts.taskRecord?.text, llrRecords, unreadableLlrs);
  const text = traceFileOf({ task: args.task, status: { path: `${dir}/status.md`, text: statusText }, ...facts, traceDepth });
  const out = `${VERIFICATION_DIR}/trace/${args.task}.md`;
  await mkdir(join(args.root, VERIFICATION_DIR, 'trace'), { recursive: true });
  await writeFile(join(args.root, out), text, 'utf-8');
  return { code: 0, text: `${text}\nWritten to ${out}.\n` };
}
