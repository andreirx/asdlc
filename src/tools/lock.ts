/**
 * `lock take|renew|release|status <name>` — the locks of PROCESS.md §6
 * (LLR-007). A lock is the directory `process/.local/locks/<name>/` holding
 * `owner.md` (`Owner`, `Token`, `Pid`, `Expires`). Names in use: a task id
 * (the coordinator's, pickup to `accepted`), `worktree` (one builder in the
 * tree) and a run id (one process per run).
 *
 * How a lock comes to exist: the directory is prepared beside its final name
 * with `owner.md` already inside, then renamed onto the name. A rename onto an
 * existing lock fails, because that directory is not empty; so exactly one
 * contender gets the name, and a lock never exists without its owner file.
 * (A bare `mkdir` followed by a write would leave an ownerless lock behind
 * when the process dies between the two calls.)
 *
 * Release and renewal belong to the holder: the token given must equal the
 * token in `owner.md`. Takeover is for an expired lock whose process is gone.
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { randomBytes } from 'node:crypto';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { LOCKS_DIR, TASKS_DIR, isPlainName, plainName, taskDir } from '../core/layout.js';
import { headerValue, readHeader } from '../core/record.js';
import { pastLimitNoticeOf } from '../core/run-record.js';
import { withLogLine, withStatusLine } from '../core/task.js';

/** PROCESS.md §11: 3 h, provisional. */
export const DEFAULT_LOCK_MS = 3 * 60 * 60 * 1000;

export interface LockOwner { readonly owner: string; readonly token: string; readonly pid: number; readonly expires: string }

export interface LockOptions {
  readonly owner: string;
  /** The process that holds the lock; a takeover never displaces a live one. Default: this process. */
  readonly pid?: number;
  readonly lengthMs?: number;
  /** Milliseconds since the epoch; a test passes its own clock. */
  readonly now?: () => number;
  readonly isAlive?: (pid: number) => boolean;
}

export type TakeResult =
  | { readonly kind: 'taken'; readonly token: string; readonly expires: string; readonly tookOverFrom?: string }
  | { readonly kind: 'held'; readonly owner: string; readonly expires: string }
  | { readonly kind: 'expired-but-running'; readonly owner: string; readonly pid: number };

export type HolderResult = 'done' | 'not-the-holder' | 'no-lock';

/** The lock's folder. The name, and every token that becomes part of a path below, is checked to be a plain name first. */
const lockDir = (root: string, name: string): string => join(root, LOCKS_DIR, plainName('lock name', name));

/** Signal 0 tests for existence without touching the process; EPERM means it exists under another user. */
export function processIsAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (cause) { return (cause as NodeJS.ErrnoException).code === 'EPERM'; }
}

const renderOwner = (o: LockOwner): string => `Owner: ${o.owner}\nToken: ${o.token}\nPid: ${o.pid}\nExpires: ${o.expires}\n`;

async function readOwnerAt(dir: string): Promise<LockOwner | undefined> {
  let text: string;
  try { text = await readFile(join(dir, 'owner.md'), 'utf-8'); } catch { return undefined; }
  const h = readHeader(text);
  return { owner: headerValue(h, 'Owner') ?? 'unknown', token: headerValue(h, 'Token') ?? '', pid: Number(headerValue(h, 'Pid') ?? '0'), expires: headerValue(h, 'Expires') ?? '' };
}

/** Who holds `name`, or `undefined` when nobody does. */
export async function readLock(root: string, name: string): Promise<LockOwner | undefined> {
  return readOwnerAt(lockDir(root, name));
}

/** An unreadable expiry counts as expired: a lock nobody can date must not hold forever. */
const expired = (o: LockOwner, now: number): boolean => !(Date.parse(o.expires) > now);

/** Create the lock for a new owner; `undefined` when the name is taken. */
async function create(root: string, name: string, opts: LockOptions): Promise<LockOwner | undefined> {
  const now = (opts.now ?? Date.now)();
  const me: LockOwner = { owner: opts.owner, token: randomBytes(16).toString('hex'), pid: opts.pid ?? process.pid, expires: new Date(now + (opts.lengthMs ?? DEFAULT_LOCK_MS)).toISOString() };
  const dir = lockDir(root, name);
  const prepared = `${dir}.new.${me.token}`;
  await mkdir(prepared, { recursive: true });
  await writeFile(join(prepared, 'owner.md'), renderOwner(me), 'utf-8');
  try { await rename(prepared, dir); return me; } catch { await rm(prepared, { recursive: true, force: true }); return undefined; }
}

/**
 * The takeover step alone, for a lock observed as `observed` (expired, its process gone). Rename the lock to a
 * name that carries the observed token — one contender succeeds — then read what was actually moved. When it is not
 * the lock that was observed (a newer one took its place in between), put it back and report `changed`.
 */
export async function takeOverExpired(root: string, name: string, observed: LockOwner, opts: LockOptions): Promise<TakeResult | 'changed'> {
  const dir = lockDir(root, name);
  const aside = `${dir}.expired.${plainName('token of the observed lock', observed.token)}`;
  try { await rename(dir, aside); } catch { return 'changed'; }
  const moved = await readOwnerAt(aside);
  if (moved?.token !== observed.token) {
    await rename(aside, dir).catch(() => { /* a third lock now has the name; the moved one stays under its expired name for a person to see */ });
    return 'changed';
  }
  const me = await create(root, name, opts);
  await rm(aside, { recursive: true, force: true });
  if (!me) return 'changed';
  return { kind: 'taken', token: me.token, expires: me.expires, tookOverFrom: observed.owner };
}

/** Take `name`, or say who holds it. A task lock is mirrored on the `Owner` line of the task's `status.md`. */
export async function takeLock(root: string, name: string, opts: LockOptions): Promise<TakeResult> {
  lockDir(root, name); // the name is checked before anything is created
  const now = opts.now ?? Date.now;
  const alive = opts.isAlive ?? processIsAlive;
  let result: TakeResult | undefined;
  for (let attempt = 0; attempt < 3 && !result; attempt++) {
    const me = await create(root, name, opts);
    if (me) { result = { kind: 'taken', token: me.token, expires: me.expires }; break; }
    const holder = await readLock(root, name);
    if (!holder) continue; // released between the two calls
    if (!expired(holder, now())) return { kind: 'held', owner: holder.owner, expires: holder.expires };
    if (alive(holder.pid)) return { kind: 'expired-but-running', owner: holder.owner, pid: holder.pid };
    const over = await takeOverExpired(root, name, holder, opts);
    if (over !== 'changed') result = over;
  }
  if (!result) {
    const holder = await readLock(root, name);
    return { kind: 'held', owner: holder?.owner ?? 'unknown', expires: holder?.expires ?? 'unknown' };
  }
  if (result.kind === 'taken') {
    await mirrorOnTaskStatus(root, name, `${opts.owner} (lock until ${result.expires})`, result.tookOverFrom === undefined ? undefined : `${new Date(now()).toISOString().slice(0, 10)} lock taken over by ${opts.owner} from ${result.tookOverFrom} (expired, its process gone)`);
  }
  return result;
}

export async function renewLock(root: string, name: string, token: string, opts: Pick<LockOptions, 'lengthMs' | 'now'> = {}): Promise<HolderResult> {
  const dir = lockDir(root, name);
  plainName('token', token);
  const holder = await readOwnerAt(dir);
  if (!holder) return 'no-lock';
  if (holder.token !== token) return 'not-the-holder';
  const next: LockOwner = { ...holder, expires: new Date((opts.now ?? Date.now)() + (opts.lengthMs ?? DEFAULT_LOCK_MS)).toISOString() };
  // Written beside the file and renamed over it: a reader never sees half an owner file.
  await writeFile(join(dir, `owner.md.${token}`), renderOwner(next), 'utf-8');
  await rename(join(dir, `owner.md.${token}`), join(dir, 'owner.md'));
  return 'done';
}

export async function releaseLock(root: string, name: string, token: string): Promise<HolderResult> {
  const dir = lockDir(root, name);
  plainName('token', token);
  const holder = await readOwnerAt(dir);
  if (!holder) return 'no-lock';
  if (holder.token !== token) return 'not-the-holder';
  const aside = `${dir}.released.${token}`;
  try { await rename(dir, aside); } catch { return 'no-lock'; }
  await rm(aside, { recursive: true, force: true });
  await mirrorOnTaskStatus(root, name, 'none', undefined);
  return 'done';
}

/** `status.md`'s `Owner` line mirrors the task lock for readers (PROCESS.md §6); other lock names have no task. */
async function mirrorOnTaskStatus(root: string, name: string, owner: string, logLine: string | undefined): Promise<void> {
  const path = join(root, taskDir(name), 'status.md');
  let text: string;
  try { text = await readFile(path, 'utf-8'); } catch { return; }
  let next = withStatusLine(text, 'Owner', owner);
  if (logLine !== undefined) next = withLogLine(next, logLine);
  await writeFile(path, next, 'utf-8');
}

export function renderTake(name: string, r: TakeResult): string {
  switch (r.kind) {
    case 'taken': return `Lock ${name} taken until ${r.expires}${r.tookOverFrom !== undefined ? ` (taken over from ${r.tookOverFrom}: expired, its process gone)` : ''}.\nToken: ${r.token}\nRenew or release with this token.\n`;
    case 'held': return `Lock ${name} is held by ${r.owner} until ${r.expires}. Nothing changed.\n`;
    case 'expired-but-running': return `Lock ${name} of ${r.owner} is expired but running (process ${r.pid} is alive). Nothing changed.\n`;
  }
}

export function renderHolder(name: string, action: 'renew' | 'release', r: HolderResult): string {
  switch (r) {
    case 'done': return `Lock ${name}: ${action === 'renew' ? 'renewed' : 'released'}.\n`;
    case 'not-the-holder': return `Lock ${name}: the token is not the holder's. Nothing changed.\n`;
    case 'no-lock': return `Lock ${name}: there is no such lock. Nothing changed.\n`;
  }
}

/** `pastNotice`: the past-limit paragraph of the run that holds the lock (LLR-023), printed after the line. */
export function renderLockStatus(name: string, o: LockOwner | undefined, now: number = Date.now(), pastNotice?: string): string {
  if (!o) return `Lock ${name}: free.\n`;
  const line = `Lock ${name}: held by ${o.owner}, process ${o.pid} (${processIsAlive(o.pid) ? 'alive' : 'gone'}), ${expired(o, now) ? 'expired' : 'expires'} ${o.expires}.\n`;
  return pastNotice === undefined ? line : `${line}${pastNotice}`;
}

/** The run a lock belongs to: `run-role <runId>` is how run-role names the owner of its run and working-tree locks. */
export function runOfOwner(owner: string): string | undefined {
  const id = /^run-role (\S+)$/.exec(owner)?.[1];
  return id !== undefined && isPlainName(id) ? id : undefined;
}

/** The record of run `runId`, wherever its task is: `process/output/tasks/<T>/runs/<runId>.md`. */
export async function findRunRecord(root: string, runId: string): Promise<{ readonly path: string; readonly task: string; readonly text: string } | undefined> {
  if (!isPlainName(runId)) return undefined;
  const tasks = await readdir(join(root, TASKS_DIR)).then((n) => n.sort()).catch(() => [] as string[]);
  for (const task of tasks) {
    const path = `${TASKS_DIR}/${task}/runs/${runId}.md`;
    const text = await readFile(join(root, path), 'utf-8').catch(() => undefined);
    if (text !== undefined) return { path, task, text };
  }
  return undefined;
}

/**
 * The past-limit paragraph for `lock status` (LLR-023): when the lock is held by `run-role <runId>` and that run's
 * record has no `Ended` line and holds the paragraph, the paragraph as the record holds it; otherwise `undefined`.
 */
export async function pastLimitNoticeOfLock(root: string, o: LockOwner | undefined): Promise<string | undefined> {
  const runId = o === undefined ? undefined : runOfOwner(o.owner);
  if (runId === undefined) return undefined;
  const record = await findRunRecord(root, runId);
  if (record === undefined || headerValue(readHeader(record.text), 'Ended') !== undefined) return undefined;
  return pastLimitNoticeOf(record.text);
}
