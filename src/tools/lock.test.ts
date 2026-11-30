/**
 * LLR-007: the lock tool and its takeover protocol (PROCESS.md §6), on a temporary directory.
 */
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readLock, releaseLock, renewLock, takeLock, takeOverExpired } from './lock.js';

describe('locks', () => {
  let root = '';
  beforeEach(async () => { root = await mkdtemp('/private/tmp/T-003-lock-'); });
  afterEach(async () => { await rm(root, { recursive: true, force: true }); });
  const HOUR = 3_600_000;
  const dead = (): boolean => false;
  const live = (): boolean => true;

  it('two concurrent takes of a free name give one holder', async () => {
    const results = await Promise.all(['a', 'b', 'c', 'd'].map((owner) => takeLock(root, 'worktree', { owner })));
    expect(results.filter((r) => r.kind === 'taken')).toHaveLength(1);
    expect(results.filter((r) => r.kind === 'held')).toHaveLength(3);
    const holder = await readLock(root, 'worktree');
    expect(results.find((r) => r.kind === 'taken')).toMatchObject({ token: holder?.token });
    // nothing is left beside the lock: no prepared directory of a loser
    expect(await readdir(join(root, 'process/.local/locks'))).toEqual(['worktree']);
  });

  it('renew and release act only for the holder\'s token', async () => {
    const t = await takeLock(root, 'T-001', { owner: 'a', now: () => 0, lengthMs: HOUR });
    if (t.kind !== 'taken') throw new Error('not taken');
    const before = await readFile(join(root, 'process/.local/locks/T-001/owner.md'), 'utf-8');
    expect(await renewLock(root, 'T-001', 'not-the-token', { now: () => 5 * HOUR })).toBe('not-the-holder');
    expect(await releaseLock(root, 'T-001', 'not-the-token')).toBe('not-the-holder');
    expect(await readFile(join(root, 'process/.local/locks/T-001/owner.md'), 'utf-8')).toBe(before);
    expect(await renewLock(root, 'T-001', t.token, { now: () => HOUR, lengthMs: HOUR })).toBe('done');
    expect((await readLock(root, 'T-001'))?.expires).toBe(new Date(2 * HOUR).toISOString());
    expect(await releaseLock(root, 'T-001', t.token)).toBe('done');
    expect(await readLock(root, 'T-001')).toBeUndefined();
    expect(await releaseLock(root, 'T-001', t.token)).toBe('no-lock');
    expect(await renewLock(root, 'T-001', t.token)).toBe('no-lock');
  });

  it('an unexpired lock is held; an expired lock with a live process is left alone', async () => {
    await takeLock(root, 'worktree', { owner: 'a', pid: 4242, now: () => 0, lengthMs: HOUR });
    expect(await takeLock(root, 'worktree', { owner: 'b', now: () => HOUR - 1, isAlive: dead })).toMatchObject({ kind: 'held', owner: 'a' });
    expect(await takeLock(root, 'worktree', { owner: 'b', now: () => 2 * HOUR, isAlive: live })).toEqual({ kind: 'expired-but-running', owner: 'a', pid: 4242 });
    expect((await readLock(root, 'worktree'))?.owner).toBe('a');
  });

  it('an expired lock whose process is gone is taken over; the old token can neither release nor renew', async () => {
    const a = await takeLock(root, 'worktree', { owner: 'a', pid: 4242, now: () => 0, lengthMs: HOUR });
    if (a.kind !== 'taken') throw new Error('not taken');
    const b = await takeLock(root, 'worktree', { owner: 'b', now: () => 2 * HOUR, lengthMs: HOUR, isAlive: dead });
    expect(b).toMatchObject({ kind: 'taken', tookOverFrom: 'a' });
    expect(await releaseLock(root, 'worktree', a.token)).toBe('not-the-holder');
    expect(await renewLock(root, 'worktree', a.token)).toBe('not-the-holder');
    expect((await readLock(root, 'worktree'))?.owner).toBe('b');
    expect(await readdir(join(root, 'process/.local/locks'))).toEqual(['worktree']); // the expired directory is gone
  });

  it('a newer lock that replaced the observed one between the read and the rename is put back unchanged', async () => {
    const a = await takeLock(root, 'worktree', { owner: 'a', pid: 4242, now: () => 0, lengthMs: HOUR });
    if (a.kind !== 'taken') throw new Error('not taken');
    const observed = await readLock(root, 'worktree');
    // between this contender's read and its rename: a is released and c takes the name
    await releaseLock(root, 'worktree', a.token);
    const c = await takeLock(root, 'worktree', { owner: 'c', now: () => 2 * HOUR, lengthMs: HOUR });
    if (c.kind !== 'taken') throw new Error('not taken');
    const cFile = await readFile(join(root, 'process/.local/locks/worktree/owner.md'), 'utf-8');
    expect(await takeOverExpired(root, 'worktree', observed!, { owner: 'b', now: () => 2 * HOUR })).toBe('changed');
    expect(await readFile(join(root, 'process/.local/locks/worktree/owner.md'), 'utf-8')).toBe(cFile);
    expect(await renewLock(root, 'worktree', c.token, { now: () => 2 * HOUR })).toBe('done');
    expect(await readdir(join(root, 'process/.local/locks'))).toEqual(['worktree']);
  });

  it('a task lock is mirrored on the Owner line of status.md; a takeover adds a log line; release sets none', async () => {
    await mkdir(join(root, 'process/output/tasks/T-001'), { recursive: true });
    const status = join(root, 'process/output/tasks/T-001/status.md');
    await writeFile(status, 'State: proposed\nLevel: C\nOwner: none\n\nLog:\n- 2026-11-29 proposed\n');
    await takeLock(root, 'T-001', { owner: 'manager-1', pid: 4242, now: () => 0, lengthMs: HOUR });
    expect(await readFile(status, 'utf-8')).toBe(`State: proposed\nLevel: C\nOwner: manager-1 (lock until ${new Date(HOUR).toISOString()})\n\nLog:\n- 2026-11-29 proposed\n`);
    const b = await takeLock(root, 'T-001', { owner: 'manager-2', now: () => 2 * HOUR, lengthMs: HOUR, isAlive: dead });
    if (b.kind !== 'taken') throw new Error('not taken');
    const after = await readFile(status, 'utf-8');
    expect(after).toContain(`Owner: manager-2 (lock until ${new Date(3 * HOUR).toISOString()})`);
    expect(after.trimEnd().split('\n').pop()).toBe('- 1970-01-01 lock taken over by manager-2 from manager-1 (expired, its process gone)');
    await releaseLock(root, 'T-001', b.token);
    expect(await readFile(status, 'utf-8')).toContain('Owner: none\n');
  });

  it('a lock name that is not one plain file name is refused before any file is touched; the neighbouring files survive (R-T-003-1 correction 1)', async () => {
    // An owner file with a known token is planted where an escaping name would resolve: in process/.local (name "..")
    // and in the locks folder itself (names "." and ""). A release that followed the name would remove that folder.
    const token = 'a'.repeat(32);
    const planted = `Owner: x\nToken: ${token}\nPid: 1\nExpires: 1970-01-01T00:00:00.000Z\n`;
    const w = await takeLock(root, 'worktree', { owner: 'w' });
    if (w.kind !== 'taken') throw new Error('not taken');
    await writeFile(join(root, 'process/.local/owner.md'), planted);
    await writeFile(join(root, 'process/.local/locks/owner.md'), planted);
    await writeFile(join(root, 'process/.local/keep.txt'), 'neighbour\n');
    await mkdir(join(root, 'process/output/tasks/T-001'), { recursive: true });
    await writeFile(join(root, 'process/output/status.md'), 'Owner: none\n');
    const worktreeOwner = await readFile(join(root, 'process/.local/locks/worktree/owner.md'), 'utf-8');

    for (const name of ['..', '.', '', '../T-001', 'a/b', '../../output', '.hidden']) {
      await expect(releaseLock(root, name, token)).rejects.toThrow(/not a plain name/);
      await expect(renewLock(root, name, token)).rejects.toThrow(/not a plain name/);
      await expect(takeLock(root, name, { owner: 'z', isAlive: dead })).rejects.toThrow(/not a plain name/);
      await expect(takeOverExpired(root, name, { owner: 'x', token, pid: 1, expires: '' }, { owner: 'z' })).rejects.toThrow(/not a plain name/);
      await expect(readLock(root, name)).rejects.toThrow(/not a plain name/);
    }

    expect(await readFile(join(root, 'process/.local/keep.txt'), 'utf-8')).toBe('neighbour\n');
    expect(await readFile(join(root, 'process/.local/owner.md'), 'utf-8')).toBe(planted);
    expect(await readFile(join(root, 'process/.local/locks/owner.md'), 'utf-8')).toBe(planted);
    expect(await readFile(join(root, 'process/.local/locks/worktree/owner.md'), 'utf-8')).toBe(worktreeOwner);
    expect(await readFile(join(root, 'process/output/status.md'), 'utf-8')).toBe('Owner: none\n');
    expect((await readdir(join(root, 'process/.local/locks'))).sort()).toEqual(['owner.md', 'worktree']);
    expect((await readdir(join(root, 'process/.local'))).sort()).toEqual(['keep.txt', 'locks', 'owner.md']);
  });

  it('a token that is not a plain name moves nothing: an expired lock whose owner file carries one is not taken over (R-T-003-1 correction 1)', async () => {
    // A takeover renames the lock to <name>.expired.<observed token>; with this token that path would be process/escaped.
    const bad = 'x/../../../escaped';
    await mkdir(join(root, 'process/.local/locks/worktree'), { recursive: true });
    const planted = `Owner: x\nToken: ${bad}\nPid: 1\nExpires: 1970-01-01T00:00:00.000Z\n`;
    await writeFile(join(root, 'process/.local/locks/worktree/owner.md'), planted);
    await expect(takeLock(root, 'worktree', { owner: 'z', isAlive: dead })).rejects.toThrow(/not a plain name/);
    await expect(releaseLock(root, 'worktree', bad)).rejects.toThrow(/not a plain name/);
    await expect(renewLock(root, 'worktree', bad)).rejects.toThrow(/not a plain name/);
    expect(await readFile(join(root, 'process/.local/locks/worktree/owner.md'), 'utf-8')).toBe(planted);
    expect(await readdir(join(root, 'process'))).toEqual(['.local']);
    expect(await readdir(join(root, 'process/.local/locks'))).toEqual(['worktree']);
  });
});
