/**
 * The candidate of a task, computed from a working tree (PROCESS.md §2;
 * LLR-004). Git is called directly, as `orient` does; the rules for what
 * counts are in `core/candidate`. It reads the tree and writes nothing.
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { execFile } from 'node:child_process';
import { lstat, readFile, readlink } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { candidateId, contentDigest, inCandidateScope, type CandidateFile } from '../core/candidate.js';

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

export interface CandidateOfTree { readonly candidate: string; readonly baseline: string; readonly content: string; readonly files: number }

/** `<HEAD>+<content>` for the working tree at `root` (LLR-004). */
export async function candidateOfTree(root: string, scope: readonly string[]): Promise<CandidateOfTree> {
  const baseline = (await git(root, ['rev-parse', 'HEAD'])).trim();
  const { content, files } = await contentDigestOfTree(root, scope);
  return { candidate: candidateId(baseline, content), baseline, content, files };
}
