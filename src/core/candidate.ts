/**
 * Candidate identity (PROCESS.md §2; LLR-004), pure. `Candidate` =
 * `<baseline>+<content>`: the baseline commit and a sha256 over the files in
 * the task's `Files` scope. Listing and reading the files is the tool's
 * (`tools/candidate`); this module only says which paths count and how their
 * bytes become one digest, and which recorded candidate is a task's current one
 * (LLR-018).
 *
 * @module core
 * @maturity PROTOTYPE
 */

import { createHash } from 'node:crypto';
import { LOCAL_DIR, OUTPUT_DIR, VERIFICATION_DIR } from './layout.js';
import { headerValue, readHeader } from './record.js';

/** Never part of a candidate: bookkeeping and status changes must not move the identity. */
export const CANDIDATE_EXCLUDED_DIRS = [OUTPUT_DIR, VERIFICATION_DIR, LOCAL_DIR] as const;

const under = (path: string, dir: string): boolean => path === dir || path.startsWith(`${dir.replace(/\/$/, '')}/`);

/** Is `path` (repository-relative, POSIX) inside one of the task's `Files` paths? */
export function inFilesScope(path: string, scope: readonly string[]): boolean {
  return scope.some((s) => under(path, s));
}

/** In the `Files` scope and not under a folder the candidate never covers. */
export function inCandidateScope(path: string, scope: readonly string[]): boolean {
  return inFilesScope(path, scope) && !CANDIDATE_EXCLUDED_DIRS.some((d) => under(path, d));
}

export interface CandidateFile { readonly path: string; readonly bytes: Uint8Array }

/**
 * sha256 over the files in byte order of their paths. Each file contributes
 * `<path> NUL <byte length> NUL <bytes>`: the path makes a rename visible, the
 * length keeps two files from reading as one longer file.
 */
export function contentDigest(files: readonly CandidateFile[]): string {
  const hash = createHash('sha256');
  const ordered = [...files].sort((a, b) => Buffer.compare(Buffer.from(a.path), Buffer.from(b.path)));
  for (const f of ordered) {
    hash.update(`${f.path}\0${f.bytes.byteLength}\0`);
    hash.update(f.bytes);
  }
  return hash.digest('hex');
}

export function candidateId(baseline: string, content: string): string {
  return `${baseline}+${content}`;
}

// ---------------------------------------------------------------- the current candidate of a task (LLR-018)

/** A file of a task's `runs/` folder: its name and its text. */
export interface RunFile { readonly name: string; readonly text: string }

/** What the newest finished builder run of a task recorded (LLR-018). */
export type RecordedCandidate =
  /** No builder run record of the task has an `Ended` line: the current candidate is the working tree's. */
  | { readonly kind: 'none' }
  /** The newest finished builder run recorded this candidate: it is the task's current candidate. */
  | { readonly kind: 'recorded'; readonly runId: string; readonly candidate: string }
  /** The newest finished builder run has no readable `Candidate`: the current candidate is unknown. */
  | { readonly kind: 'unreadable'; readonly runId: string };

/**
 * Of the records `<task>-builder-<n>.md` in `runs` that have an `Ended` line, the one with the highest `n` (numeric),
 * and the `Candidate` it recorded. A run with no `Ended` (in progress or interrupted) is passed over. An older run is
 * never used in place of the newest finished one: a review of an earlier round would then decide after a later round.
 * The value is a claim from a record: it is compared, never used as a path.
 */
export function newestFinishedBuilderCandidate(task: string, runs: readonly RunFile[]): RecordedCandidate {
  const prefix = `${task}-builder-`;
  let newest: { n: number; runId: string; text: string } | undefined;
  for (const r of runs) {
    if (!r.name.startsWith(prefix) || !r.name.endsWith('.md')) continue;
    const n = Number(r.name.slice(prefix.length, -3));
    if (!Number.isInteger(n) || n <= 0) continue;
    if (headerValue(readHeader(r.text), 'Ended') === undefined) continue;
    if (newest === undefined || n > newest.n) newest = { n, runId: r.name.slice(0, -3), text: r.text };
  }
  if (newest === undefined) return { kind: 'none' };
  const candidate = headerValue(readHeader(newest.text), 'Candidate');
  return candidate === undefined ? { kind: 'unreadable', runId: newest.runId } : { kind: 'recorded', runId: newest.runId, candidate };
}

/** Where a task's current candidate comes from (LLR-018). */
export type CandidateSource =
  | { readonly kind: 'builder run'; readonly runId: string }
  /** The task has no finished builder run record: today's rule, the working tree. */
  | { readonly kind: 'working tree' };

/** How `gate`'s head line and `run-role`'s context name a source: `builder run <id>` or `working tree`. */
export const sourceName = (s: CandidateSource): string => (s.kind === 'builder run' ? `builder run ${s.runId}` : 'working tree');

/** The one line `gate` and `run-role` print when the working tree gives another candidate than the recorded one. */
export const movedTreeLine = (runId: string, treeCandidate: string): string =>
  `The working tree has moved on since builder run ${runId}: its candidate is now ${treeCandidate}.`;

/** The line in its place when the working tree's candidate cannot be computed. */
export const treeNotComputedLine = (reason: string): string => `The working tree's candidate cannot be computed: ${reason}.`;
