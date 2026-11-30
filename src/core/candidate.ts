/**
 * Candidate identity (PROCESS.md §2; LLR-004), pure. `Candidate` =
 * `<baseline>+<content>`: the baseline commit and a sha256 over the files in
 * the task's `Files` scope. Listing and reading the files is the tool's
 * (`tools/candidate`); this module only says which paths count and how their
 * bytes become one digest.
 *
 * @module core
 * @maturity PROTOTYPE
 */

import { createHash } from 'node:crypto';
import { LOCAL_DIR, OUTPUT_DIR, VERIFICATION_DIR } from './layout.js';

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
