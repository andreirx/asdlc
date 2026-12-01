/**
 * `asdlc level --task <T>` (LLR-036 … LLR-039, DDD-003): read the facts the proposal needs and hand them to the policy
 * in `core/level`; print the proposal, its reasons and the recorded level against it. It writes nothing, changes no
 * record and calls no model. `tools/gate` calls `gatherLevelInput` for the gate's `level` check (LLR-040, D-2).
 *
 * Absence is only `ENOENT` or `ENOTDIR`; any other read error is a fact with its reason, never evidence that the file,
 * the decision or the directory is not there (R-T-024-1 change 2; the T-025 ledger rule).
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { compareLevel, failureModesFilesToRead, NO_FILES, proposeLevel, renderLevel, type DecisionsRead, type DecisionText, type FileRead, type LevelInput, type ScopePath } from '../core/level.js';
import { INPUT_DIR, isPlainName, notPlainName, taskDir } from '../core/layout.js';
import { headerList, headerValue, readHeader } from '../core/record.js';
import { parseLevel } from '../core/task.js';
import { readSourceFacts } from './depgraph.js';
import { readInside } from './impact.js';

const FAILURE_MODES_DIR = `${INPUT_DIR}/failure-modes`;
const DECISIONS_DIR = `${INPUT_DIR}/decisions`;

const firstLine = (cause: unknown): string => String((cause as { message?: unknown }).message ?? cause).split('\n')[0] ?? 'unknown error';
const isAbsent = (cause: unknown): boolean => ['ENOENT', 'ENOTDIR'].includes(String((cause as { code?: unknown }).code));

/** A file under the root: its text, a confirmed absence, or why it could not be read. */
async function readPlain(root: string, rel: string): Promise<FileRead> {
  try { return { kind: 'text', text: await readFile(join(root, rel), 'utf-8') }; }
  catch (cause) { return isAbsent(cause) ? { kind: 'absent' } : { kind: 'unreadable', reason: firstLine(cause) }; }
}

/** The scope of `task.md`: its `Files` paths, each stat-ed under the root, or why there is none to judge. */
async function readScopeOf(root: string, task: string): Promise<LevelInput['scope']> {
  const path = `${taskDir(task)}/task.md`;
  const r = await readPlain(root, path);
  if (r.kind === 'unreadable') return { unknown: `${path} could not be read (${r.reason})`, record: path };
  if (r.kind === 'absent') return { unknown: NO_FILES };
  const header = readHeader(r.text);
  if (headerValue(header, 'Files') === undefined) return { unknown: NO_FILES, record: path };
  const scope: ScopePath[] = [];
  for (const given of headerList(header, 'Files')) {
    if (given.startsWith('/')) { scope.push({ given, isExistingDirectory: false }); continue; }
    try { scope.push({ given, isExistingDirectory: (await stat(join(root, given))).isDirectory() }); }
    catch (cause) { scope.push(isAbsent(cause) ? { given, isExistingDirectory: false } : { given, isExistingDirectory: false, kindUnknown: firstLine(cause) }); }
  }
  return scope;
}

/** The decision records (every `.md` but the README), through real paths inside the repository. */
async function readDecisions(root: string, realRoot: string | undefined, rootReason: string | undefined): Promise<DecisionsRead> {
  let names: string[];
  try { names = (await readdir(join(root, DECISIONS_DIR))).filter((n) => n.endsWith('.md') && n !== 'README.md').sort(); }
  catch (cause) { return isAbsent(cause) ? { texts: [], unreadable: [] } : { texts: [], unreadable: [], unlisted: firstLine(cause) }; }
  const texts: DecisionText[] = [];
  const unreadable: { path: string; reason: string }[] = [];
  for (const n of names) {
    const path = `${DECISIONS_DIR}/${n}`;
    const r: FileRead = realRoot === undefined ? { kind: 'unreadable', reason: rootReason ?? 'the root cannot be resolved' } : await readInside(realRoot, root, path);
    if (r.kind === 'text') texts.push({ path, text: r.text });
    else if (r.kind === 'unreadable') unreadable.push({ path, reason: r.reason });
  }
  return { texts, unreadable };
}

/**
 * Everything `proposeLevel` and `compareLevel` need, read from the repository at `root` for `task`. Read failures are
 * returned as facts, never thrown (B-T-024-1, D-2).
 */
export async function gatherLevelInput(root: string, task: string): Promise<LevelInput> {
  const scope = await readScopeOf(root, task);
  const source = await readSourceFacts(root);
  let realRoot: string | undefined;
  let rootReason: string | undefined;
  try { realRoot = await realpath(root); } catch (cause) { rootReason = `the root ${root} cannot be resolved (${firstLine(cause)})`; }
  const read = async (rel: string, within?: string): Promise<FileRead> =>
    (realRoot === undefined ? { kind: 'unreadable', reason: rootReason ?? 'the root cannot be resolved' } : readInside(realRoot, root, rel, within));
  const levelsFile = await read(`${INPUT_DIR}/levels.md`);
  const failureModes = new Map<string, FileRead>();
  for (const file of failureModesFilesToRead(scope, source)) failureModes.set(file, await read(file, FAILURE_MODES_DIR));
  return { scope, source, levelsFile, failureModes, decisions: await readDecisions(root, realRoot, rootReason) };
}

/** `asdlc level --task <T>`: exit 2 for a task id that is not a plain name; 0 otherwise (LLR-039). */
export async function runLevel(args: { root: string; task: string }): Promise<{ code: number; text: string }> {
  const { root, task } = args;
  if (!isPlainName(task)) return { code: 2, text: `${notPlainName('task id', task)}\n` };
  const statusPath = `${taskDir(task)}/status.md`;
  const status = await readPlain(root, statusPath);
  if (status.kind === 'absent') return { code: 0, text: `level — ${task}: no ${statusPath}; there is no task to judge.\n` };
  const input = await gatherLevelInput(root, task);
  const proposal = proposeLevel(input);
  const statusWhy = status.kind === 'unreadable' ? `${statusPath} could not be read (${status.reason}); the recorded level is unknown` : undefined;
  const recorded = status.kind === 'text' ? parseLevel(headerValue(readHeader(status.text), 'Level')) : undefined;
  const comparison = compareLevel(proposal, recorded, input.decisions, task, statusWhy);
  return { code: 0, text: renderLevel(task, proposal, recorded, comparison, statusWhy === undefined ? [] : [statusWhy]) };
}
