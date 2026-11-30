/**
 * The candidate of a task, computed from a working tree (PROCESS.md §2;
 * LLR-004, LLR-017), the task's start commit it is based on (LLR-015), and the
 * task's current candidate: the one its newest finished builder run recorded
 * (LLR-018). Git is called directly, as `orient` does; the rules for what
 * counts are in `core/candidate`. It reads the tree, `status.md` and the run
 * records, and writes nothing.
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { execFile } from 'node:child_process';
import { lstat, readdir, readFile, readlink } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { candidateId, contentDigest, inCandidateScope, movedTreeLine, newestFinishedBuilderCandidate, treeNotComputedLine, type CandidateFile, type CandidateSource, type RunFile } from '../core/candidate.js';
import { taskDir } from '../core/layout.js';
import { BLANK_START_COMMIT, parseStatus, startCommitForm } from '../core/task.js';

export { BLANK_START_COMMIT };

const execFileAsync = promisify(execFile);
const MAX = 256 * 1024 * 1024;

async function git(cwd: string, args: readonly string[]): Promise<string> {
  const { stdout } = await execFileAsync('git', ['-C', cwd, '-c', 'core.quotePath=false', ...args], { maxBuffer: MAX, encoding: 'utf-8' });
  return stdout;
}

/** The content half of the identity for the tree at `treeRoot`: sha256 over the files of `scope` that exist there. */
export async function contentDigestOfTree(treeRoot: string, scope: readonly string[]): Promise<{ content: string; files: number }> {
  if (scope.length === 0) return { content: contentDigest([]), files: 0 };
  // Tracked and untracked, minus what git ignores. A tracked file deleted from the tree is still listed: it is dropped below.
  const listed = (await git(treeRoot, ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...scope])).split('\0');
  const files: CandidateFile[] = [];
  for (const path of [...new Set(listed)].filter((p) => p !== '' && inCandidateScope(p, scope))) {
    const abs = join(treeRoot, path);
    const info = await lstat(abs).catch(() => undefined);
    if (!info) continue;
    // A symbolic link contributes where it points, not what is there: the link is the file in the tree.
    if (info.isSymbolicLink()) files.push({ path, bytes: Buffer.from(await readlink(abs)) });
    else if (info.isFile()) files.push({ path, bytes: await readFile(abs) });
  }
  return { content: contentDigest(files), files: files.length };
}

/** The task's start commit as `status.md` states it (LLR-015). */
export type StartCommit =
  /**
   * No start commit recorded: the baseline is `HEAD`, as before T-007. `blank`: the line is there with an empty value
   * (every tool that falls back to `HEAD` for it warns, `BLANK_START_COMMIT`); otherwise the line is absent.
   */
  | { readonly kind: 'none'; readonly blank: boolean }
  /** A commit git resolves; `id` is its full object name. */
  | { readonly kind: 'commit'; readonly id: string }
  /** A line whose value is not a commit of this repository. */
  | { readonly kind: 'unreadable'; readonly value: string };

/** The reason every tool gives for an unreadable start commit (LLR-016, LLR-017). */
export const startCommitNotACommit = (value: string): string => `start commit ${value} is not a commit in this repository`;

/** Reads the `Start commit` of a `status.md` text and asks git whether it is a commit. A value of another form is not passed to git. */
export async function resolveStartCommit(root: string, statusText: string): Promise<StartCommit> {
  const status = parseStatus(statusText);
  const value = status.startCommit;
  if (value === undefined) return { kind: 'none', blank: status.startCommitBlank };
  const id = startCommitForm(value);
  if (id === undefined) return { kind: 'unreadable', value };
  const resolved = await git(root, ['rev-parse', '--verify', '--quiet', `${id}^{commit}`]).then((o) => o.trim(), () => '');
  return resolved === '' ? { kind: 'unreadable', value } : { kind: 'commit', id: resolved };
}

/** The full id of `HEAD` in the tree at `root`. */
export async function headCommit(root: string): Promise<string> {
  return (await git(root, ['rev-parse', 'HEAD'])).trim();
}

export type TaskCandidate =
  | { readonly kind: 'known'; readonly candidate: string; readonly baseline: string; readonly basis: 'start commit' | 'HEAD'; readonly content: string; readonly files: number;
      /** The baseline is `HEAD` because the `Start commit` line has an empty value. */
      readonly blankStartCommit: boolean }
  | { readonly kind: 'unknown'; readonly startCommit: string; readonly reason: string };

/**
 * The working tree's candidate of `task` at `root` (LLR-017): `<start commit>+<content>` over `scope`, or
 * `<HEAD>+<content>` when `status.md` has no `Start commit` line; unknown when that line is not a commit. The one
 * computation of the tree's candidate: `run-role` records it at a builder run's end, and `currentCandidateOfTask`
 * compares it with the recorded one.
 */
export async function candidateOfTask(root: string, task: string, scope: readonly string[]): Promise<TaskCandidate> {
  const statusText = await readFile(join(root, taskDir(task), 'status.md'), 'utf-8').catch(() => '');
  const start = await resolveStartCommit(root, statusText);
  if (start.kind === 'unreadable') return { kind: 'unknown', startCommit: start.value, reason: startCommitNotACommit(start.value) };
  const baseline = start.kind === 'commit' ? start.id : await headCommit(root);
  const { content, files } = await contentDigestOfTree(root, scope);
  return { kind: 'known', candidate: candidateId(baseline, content), baseline, basis: start.kind === 'commit' ? 'start commit' : 'HEAD', content, files, blankStartCommit: start.kind === 'none' && start.blank };
}

export type CurrentCandidate =
  | { readonly kind: 'known'; readonly candidate: string; readonly source: CandidateSource;
      /** The tree's candidate; `undefined` when it could not be computed (`treeLine` says why). */
      readonly tree: Extract<TaskCandidate, { kind: 'known' }> | undefined;
      /** The moved-tree line, or the line saying the tree's candidate cannot be computed; `undefined` when the tree equals the candidate. */
      readonly treeLine: string | undefined;
      /** The `Start commit` value when it is not a commit of the repository (LLR-015). */
      readonly unreadableStartCommit: string | undefined }
  | { readonly kind: 'unknown'; readonly reason: string; readonly source: CandidateSource | undefined;
      /** The tree's candidate, when it could be computed (for the warning on an empty `Start commit` line). */
      readonly tree: Extract<TaskCandidate, { kind: 'known' }> | undefined;
      readonly unreadableStartCommit: string | undefined };

/** The tree's candidate of `task`, or why it cannot be computed. `scope` is `undefined` when `Files` could not be read. */
async function treeCandidate(root: string, task: string, scope: readonly string[] | undefined): Promise<TaskCandidate | { kind: 'no-files' }> {
  return scope === undefined ? { kind: 'no-files' } : candidateOfTask(root, task, scope);
}

const NO_FILES = 'task.md gives no readable Files';

/**
 * The current candidate of `task` (LLR-018): the `Candidate` of its newest finished builder run record; the working
 * tree's (LLR-017) only when the task has no finished builder run. When there is a recorded one, the tree's is
 * computed too and a line says when it differs or cannot be computed. `gate` judges records against this candidate,
 * and `run-role` gives it to a reviewer or verifier. `scope` is the task's `Files`; `undefined` when it could not be read.
 */
export async function currentCandidateOfTask(root: string, task: string, scope: readonly string[] | undefined): Promise<CurrentCandidate> {
  const dir = join(root, taskDir(task), 'runs');
  const names = await readdir(dir).catch(() => [] as string[]);
  const runs: RunFile[] = [];
  for (const name of names) {
    if (!name.startsWith(`${task}-builder-`)) continue;
    const text = await readFile(join(dir, name), 'utf-8').catch(() => undefined);
    if (text !== undefined) runs.push({ name, text });
  }
  const recorded = newestFinishedBuilderCandidate(task, runs);
  const tree = await treeCandidate(root, task, scope);
  const treeKnown = tree.kind === 'known' ? tree : undefined;
  const treeWhy = tree.kind === 'unknown' ? tree.reason : tree.kind === 'no-files' ? NO_FILES : undefined;
  const unreadableStartCommit = tree.kind === 'unknown' ? tree.startCommit : undefined;
  switch (recorded.kind) {
    case 'none':
      return treeKnown !== undefined
        ? { kind: 'known', candidate: treeKnown.candidate, source: { kind: 'working tree' }, tree: treeKnown, treeLine: undefined, unreadableStartCommit }
        : { kind: 'unknown', reason: treeWhy ?? NO_FILES, source: undefined, tree: undefined, unreadableStartCommit };
    case 'unreadable':
      return { kind: 'unknown', reason: `the newest finished builder run, ${recorded.runId}, has no readable Candidate`, source: { kind: 'builder run', runId: recorded.runId }, tree: treeKnown, unreadableStartCommit };
    case 'recorded': {
      const treeLine = treeKnown === undefined ? treeNotComputedLine(treeWhy ?? NO_FILES)
        : treeKnown.candidate !== recorded.candidate ? movedTreeLine(recorded.runId, treeKnown.candidate) : undefined;
      return { kind: 'known', candidate: recorded.candidate, source: { kind: 'builder run', runId: recorded.runId }, tree: treeKnown, treeLine, unreadableStartCommit };
    }
  }
}
