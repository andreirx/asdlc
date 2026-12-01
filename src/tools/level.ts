/**
 * `asdlc level --task <T>` (LLR-036 … LLR-039, DDD-003): read the facts the proposal needs and hand them to the policy
 * in `core/level`; print the proposal, its reasons and the recorded level against it. It writes nothing, changes no
 * record and calls no model. `tools/gate` calls `gatherLevelInput` for the gate's `level` check (LLR-040, D-2).
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { compareLevel, failureModesFilesToRead, proposeLevel, renderLevel, type DecisionText, type FileRead, type LevelInput, type ScopePath } from '../core/level.js';
import { INPUT_DIR, isPlainName, notPlainName, taskDir } from '../core/layout.js';
import { headerList, headerValue, readHeader } from '../core/record.js';
import { parseLevel } from '../core/task.js';
import { readSourceFacts } from './depgraph.js';
import { readInside, type Read } from './impact.js';

const FAILURE_MODES_DIR = `${INPUT_DIR}/failure-modes`;

const firstLine = (cause: unknown): string => String((cause as { message?: unknown }).message ?? cause).split('\n')[0] ?? 'unknown error';

/** The repository's real path, or the reason it cannot be had (every contained read then reports it). */
async function realRootOf(root: string): Promise<{ real: string } | { reason: string }> {
  try { return { real: await realpath(root) }; } catch (cause) { return { reason: `the root ${root} cannot be resolved (${firstLine(cause)})` }; }
}

const asFileRead = (r: Read): FileRead => r;

/**
 * Everything `proposeLevel` needs, read from the repository at `root`, for the scope the caller read from `task.md`
 * (`undefined`: no `Files`). Read failures are returned as facts, never thrown (B-T-024-1, D-2).
 */
export async function gatherLevelInput(root: string, scopeWords: readonly string[] | undefined): Promise<LevelInput> {
  let scope: ScopePath[] | undefined;
  if (scopeWords !== undefined) {
    scope = [];
    for (const given of scopeWords) {
      let isExistingDirectory = false;
      if (!given.startsWith('/')) {
        try { isExistingDirectory = (await stat(join(root, given))).isDirectory(); } catch { /* not there: read as its text says */ }
      }
      scope.push({ given, isExistingDirectory });
    }
  }
  const source = await readSourceFacts(root);
  const realRoot = await realRootOf(root);
  const read = async (rel: string, within?: string): Promise<FileRead> =>
    ('real' in realRoot ? asFileRead(await readInside(realRoot.real, root, rel, within)) : { kind: 'unreadable', reason: realRoot.reason });
  const levelsFile = await read(`${INPUT_DIR}/levels.md`);
  const failureModes = new Map<string, FileRead>();
  for (const file of failureModesFilesToRead(scope, source)) failureModes.set(file, await read(file, FAILURE_MODES_DIR));
  return { scope, source, levelsFile, failureModes };
}

/** The decision records under `process/input/decisions/` (the gate's reading: every `.md` but the README). */
async function readDecisions(root: string): Promise<DecisionText[]> {
  const dir = `${INPUT_DIR}/decisions`;
  let names: string[];
  try { names = (await readdir(join(root, dir))).filter((n) => n.endsWith('.md') && n !== 'README.md').sort(); } catch { return []; }
  const out: DecisionText[] = [];
  for (const n of names) { try { out.push({ path: `${dir}/${n}`, text: await readFile(join(root, dir, n), 'utf-8') }); } catch { /* not a readable file */ } }
  return out;
}

/** `asdlc level --task <T>`: exit 2 for a task id that is not a plain name; 0 otherwise (LLR-039). */
export async function runLevel(args: { root: string; task: string }): Promise<{ code: number; text: string }> {
  const { root, task } = args;
  if (!isPlainName(task)) return { code: 2, text: `${notPlainName('task id', task)}\n` };
  const dir = taskDir(task);
  let statusText: string;
  try { statusText = await readFile(join(root, dir, 'status.md'), 'utf-8'); }
  catch { return { code: 0, text: `level — ${task}: no ${dir}/status.md; there is no task to judge.\n` }; }
  let taskText: string | undefined;
  try { taskText = await readFile(join(root, dir, 'task.md'), 'utf-8'); } catch { taskText = undefined; }
  const header = taskText !== undefined ? readHeader(taskText) : undefined;
  const scope = header !== undefined && headerValue(header, 'Files') !== undefined ? headerList(header, 'Files') : undefined;
  const proposal = proposeLevel(await gatherLevelInput(root, scope));
  const recorded = parseLevel(headerValue(readHeader(statusText), 'Level'));
  const comparison = compareLevel(proposal, recorded, await readDecisions(root), task);
  return { code: 0, text: renderLevel(task, proposal, recorded, comparison) };
}
