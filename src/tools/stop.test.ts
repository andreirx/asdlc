/**
 * T-009, LLR-024: `asdlc stop <runId>`. The refusals run on lock files a test writes; the stop itself runs with real
 * processes, as run-role-restart.test.ts does: `asdlc run-role` as its own process, a fake `claude` first on the PATH
 * that blocks until it is killed, then `asdlc stop` as its own process.
 */
import { execFile as execFileCallback, spawn } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { init } from './init.js';
import { processIsAlive, releaseLock, takeLock } from './lock.js';
import { stopRun } from './stop.js';
import { writeFixtureAssignments } from './test-fixtures.js';

const execFile = promisify(execFileCallback);
const exists = (p: string): Promise<boolean> => stat(p).then(() => true).catch(() => false);
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
async function waitFor(check: () => Promise<boolean>, ms: number, what: string): Promise<void> {
  for (const end = Date.now() + ms; Date.now() < end;) { if (await check()) return; await sleep(25); }
  throw new Error(`timed out waiting for ${what}`);
}

/** Reads the pack, says it started, then blocks until a signal ends it. */
const FAKE_CLAUDE = `#!/usr/bin/env node
const fs = require('node:fs');
const dir = process.env.FAKE_PROVIDER_DIR;
process.stdin.on('data', () => {});
process.stdin.on('end', () => {
  console.log(JSON.stringify({ type: 'system', subtype: 'init', session_id: 'fake-session-1' }));
  fs.writeFileSync(dir + '/started', String(process.pid));
  setInterval(() => {}, 1000);
});
`;

describe('asdlc stop', () => {
  const asdlcRoot = process.cwd();
  let repo = ''; let fake = '';
  const locks = (): Promise<string[]> => readdir(join(repo, 'process/.local/locks')).then((n) => n.sort()).catch(() => []);

  beforeEach(async () => {
    repo = await mkdtemp('/private/tmp/T-009-stop-');
    fake = await mkdtemp('/private/tmp/T-009-fake-');
    await writeFile(join(fake, 'claude'), FAKE_CLAUDE); await chmod(join(fake, 'claude'), 0o755);
    const git = (...args: string[]): Promise<unknown> => execFile('git', ['-C', repo, ...args]);
    await git('init', '-q'); await git('config', 'user.email', 't@example.com'); await git('config', 'user.name', 't');
    await init(repo);
    await writeFixtureAssignments(repo);
    await mkdir(join(repo, 'src')); await writeFile(join(repo, 'src/orders.ts'), 'export const one = 1;\n');
    await mkdir(join(repo, 'process/output/tasks/T-B'), { recursive: true });
    await writeFile(join(repo, 'process/output/tasks/T-B/task.md'), '# T-B\n\nFiles: src/\n\nAcceptance: built.\n');
    await writeFile(join(repo, 'process/output/tasks/T-B/status.md'), 'State: specified\nLevel: C\nOwner: none\nBuilder conversation: none\n\nLog:\n- proposed\n');
    await git('add', '-A'); await git('commit', '-q', '-m', 'base');
  });
  afterEach(async () => { await rm(repo, { recursive: true, force: true }); await rm(fake, { recursive: true, force: true }); });

  it('refuses, changes nothing and exits 1 when there is nothing to stop; exits 2 on a name that is not plain', async () => {
    const sent: number[] = [];
    const said: string[] = [];
    const say = (text: string): void => { said.push(text); };
    const terminate = (pid: number): void => { sent.push(pid); };

    const free = await stopRun(repo, 'T-B-builder-1', say, { terminate });
    expect(free).toEqual({ exit: 1, text: 'Nothing stopped: run T-B-builder-1 is not running (its lock is free); no run record has that name.\n' });

    await mkdir(join(repo, 'process/output/tasks/T-B/runs'), { recursive: true });
    await writeFile(join(repo, 'process/output/tasks/T-B/runs/T-B-builder-1.md'), 'Role: builder\nStarted: s\n\n# Run T-B-builder-1\n');
    await takeLock(repo, 'T-B-builder-1', { owner: 'run-role T-B-builder-1', pid: 999_999, isAlive: () => false });
    await takeLock(repo, 'worktree', { owner: 'run-role T-B-builder-1' });
    const before = await locks();
    const gone = await stopRun(repo, 'T-B-builder-1', say, { terminate, isAlive: () => false });
    expect(gone.exit).toBe(1);
    expect(gone.text).toBe('Nothing stopped: the run-role process 999999 of run T-B-builder-1 is gone; its record process/output/tasks/T-B/runs/T-B-builder-1.md has no Ended line. The provider may still run: look for it with ps (ledger src.md, T-003 correction 2).\n');

    const tree = await stopRun(repo, 'worktree', say, { terminate });
    expect(tree.exit).toBe(1);
    expect(tree.text).toContain('Nothing stopped: lock worktree is held by run-role T-B-builder-1, not by run-role worktree.');

    await takeLock(repo, 'T-B', { owner: 'manager session' });
    expect((await stopRun(repo, 'T-B', say, { terminate })).text).toContain('lock T-B is held by manager session, not by run-role T-B.');

    const bad = await stopRun(repo, '../x', say, { terminate });
    expect(bad.exit).toBe(2);
    expect(bad.text).toMatch(/^Nothing stopped: .*not a plain name/);

    // a record that already has Ended, its lock still held by a live run-role: nothing is sent, and only what was read is said
    await writeFile(join(repo, 'process/output/tasks/T-B/runs/T-B-builder-2.md'), 'Role: builder\nStarted: s\nEnded: e\nOutcome: completed\n\n# Run T-B-builder-2\n');
    await takeLock(repo, 'T-B-builder-2', { owner: 'run-role T-B-builder-2', pid: 4242 });
    const ended = await stopRun(repo, 'T-B-builder-2', say, { terminate, isAlive: () => true });
    expect(ended).toEqual({ exit: 1, text: 'Nothing stopped: run T-B-builder-2 has ended: its record process/output/tasks/T-B/runs/T-B-builder-2.md has Ended line, Outcome completed. Its lock is still held by run-role (process 4242). Nothing was sent.\n' });

    expect(sent).toEqual([]);
    expect(said).toEqual([]);
    expect(await locks()).toEqual([...before, 'T-B', 'T-B-builder-2'].sort());
  });

  it('says what it stops before the signal, then the outcome; a run that ends by itself first is reported as such (unit, no real process)', async () => {
    await mkdir(join(repo, 'process/output/tasks/T-B/runs'), { recursive: true });
    const path = join(repo, 'process/output/tasks/T-B/runs/T-B-builder-3.md');
    await writeFile(path, 'Role: builder\nProvider: codex\nModel: gpt-6.1-sol\nStarted: 2026-11-30T20:04:10Z\n\n# Run T-B-builder-3\n\nPast its time limit: this run passed its limit of 30 min at 2026-11-30T20:34:10Z and is still running. It was not stopped.\nTo stop it: asdlc stop T-B-builder-3\n');
    const lock = await takeLock(repo, 'T-B-builder-3', { owner: 'run-role T-B-builder-3', pid: 4242, isAlive: () => true });
    if (lock.kind !== 'taken') throw new Error(lock.kind);
    const events: string[] = [];
    const terminate = async (pid: number): Promise<void> => {
      events.push(`terminate ${pid}`);
      await writeFile(path, 'Role: builder\nProvider: codex\nModel: gpt-6.1-sol\nStarted: 2026-11-30T20:04:10Z\nEnded: e\nOutcome: cancelled\n\n# Run T-B-builder-3\n');
      await releaseLock(repo, 'T-B-builder-3', lock.token);
    };
    const out = await stopRun(repo, 'T-B-builder-3', (text) => { events.push(`say ${text}`); }, { isAlive: () => true, terminate: (pid) => { void terminate(pid); }, pollMs: 10 });
    // what is stopped is said first, before the signal; the result is the second message
    expect(events).toEqual([
      'say Stopping run T-B-builder-3: task T-B, builder, codex / gpt-6.1-sol, started 2026-11-30T20:04:10Z, past its time limit of 30 min since 2026-11-30T20:34:10Z. Sending SIGTERM to run-role (process 4242); it stops the provider and finishes the run record.\n',
      'terminate 4242',
    ]);
    expect(out).toEqual({ exit: 0, text: 'Run record: process/output/tasks/T-B/runs/T-B-builder-3.md\nOutcome: cancelled\n' });

    // the run ends by itself (completed) while the stop waits: stop reports the recorded outcome as it reads
    await writeFile(path, 'Role: builder\nProvider: codex\nModel: gpt-6.1-sol\nStarted: 2026-11-30T20:04:10Z\n\n# Run T-B-builder-3\n');
    const again = await takeLock(repo, 'T-B-builder-3', { owner: 'run-role T-B-builder-3', pid: 4242 });
    if (again.kind !== 'taken') throw new Error(again.kind);
    const finishes = async (): Promise<void> => {
      await writeFile(path, 'Role: builder\nProvider: codex\nModel: gpt-6.1-sol\nStarted: 2026-11-30T20:04:10Z\nEnded: e\nOutcome: completed\n\n# Run T-B-builder-3\n');
      await releaseLock(repo, 'T-B-builder-3', again.token);
    };
    const natural = await stopRun(repo, 'T-B-builder-3', () => undefined, { isAlive: () => true, terminate: () => { void finishes(); }, pollMs: 10 });
    expect(natural).toEqual({ exit: 1, text: 'Run record: process/output/tasks/T-B/runs/T-B-builder-3.md\nOutcome: completed\n' });

    // a recorded failure: the record's outcome as it reads, and nothing inferred about the signal (R-T-009-3)
    await writeFile(path, 'Role: builder\nProvider: codex\nModel: gpt-6.1-sol\nStarted: 2026-11-30T20:04:10Z\n\n# Run T-B-builder-3\n');
    const failing = await takeLock(repo, 'T-B-builder-3', { owner: 'run-role T-B-builder-3', pid: 4242 });
    if (failing.kind !== 'taken') throw new Error(failing.kind);
    const fails = async (): Promise<void> => {
      await writeFile(path, 'Role: builder\nProvider: codex\nModel: gpt-6.1-sol\nStarted: 2026-11-30T20:04:10Z\nEnded: e\nOutcome: failed\n\n# Run T-B-builder-3\n');
      await releaseLock(repo, 'T-B-builder-3', failing.token);
    };
    const failed = await stopRun(repo, 'T-B-builder-3', () => undefined, { isAlive: () => true, terminate: () => { void fails(); }, pollMs: 10 });
    expect(failed).toEqual({ exit: 1, text: 'Run record: process/output/tasks/T-B/runs/T-B-builder-3.md\nOutcome: failed\n' });

    // the process is gone at the moment of the signal (ESRCH) and the record has no Ended line: stop does not throw;
    // it says the signal was not sent and what the record shows, and sends nothing more (R-T-009-2 item 1)
    await writeFile(path, 'Role: builder\nProvider: codex\nModel: gpt-6.1-sol\nStarted: 2026-11-30T20:04:10Z\n\n# Run T-B-builder-3\n');
    const gone = await takeLock(repo, 'T-B-builder-3', { owner: 'run-role T-B-builder-3', pid: 4242 });
    if (gone.kind !== 'taken') throw new Error(gone.kind);
    let signals = 0;
    const exitedFirst = await stopRun(repo, 'T-B-builder-3', () => undefined, { isAlive: () => true, terminate: () => {
      signals += 1;
      throw Object.assign(new Error('kill ESRCH'), { code: 'ESRCH' });
    } });
    expect(signals).toBe(1);
    expect(exitedFirst.exit).toBe(1);
    expect(exitedFirst.text).toBe('SIGTERM was not sent: process 4242 no longer exists (ESRCH).\nRun record: process/output/tasks/T-B/runs/T-B-builder-3.md\nOutcome: not recorded — the record has no Ended line. The provider may still run: look for it with ps (ledger src.md, T-003 correction 2).\n');
    await releaseLock(repo, 'T-B-builder-3', gone.token);
    // the reviewer's case: the run publishes Ended and Outcome completed and releases its lock, then the signal finds
    // no process (done synchronously inside the fake signal, which runs between the liveness check and the result)
    const regained = await takeLock(repo, 'T-B-builder-3', { owner: 'run-role T-B-builder-3', pid: 4242 });
    if (regained.kind !== 'taken') throw new Error(regained.kind);
    const publishedFirst = await stopRun(repo, 'T-B-builder-3', () => undefined, { isAlive: () => true, terminate: () => {
      writeFileSync(path, 'Role: builder\nStarted: s\nEnded: e\nOutcome: completed\n\n# Run T-B-builder-3\n');
      rmSync(join(repo, 'process/.local/locks/T-B-builder-3'), { recursive: true });
      throw Object.assign(new Error('kill ESRCH'), { code: 'ESRCH' });
    } });
    expect(publishedFirst).toEqual({ exit: 1, text: 'SIGTERM was not sent: process 4242 no longer exists (ESRCH).\nRun record: process/output/tasks/T-B/runs/T-B-builder-3.md\nOutcome: completed\n' });

    // a signal the system refuses for another reason
    await writeFile(path, 'Role: builder\nStarted: s\n\n# Run T-B-builder-3\n');
    const held2 = await takeLock(repo, 'T-B-builder-3', { owner: 'run-role T-B-builder-3', pid: 4242 });
    if (held2.kind !== 'taken') throw new Error(held2.kind);
    const refused = await stopRun(repo, 'T-B-builder-3', () => undefined, { isAlive: () => true, terminate: () => { throw Object.assign(new Error('kill EPERM'), { code: 'EPERM' }); } });
    expect(refused.exit).toBe(1);
    expect(refused.text).toMatch(/^SIGTERM was not sent: the system refused it \(EPERM\)\.\nRun record: /);
    await releaseLock(repo, 'T-B-builder-3', held2.token);

    // the record has Ended but no readable Outcome after the release: only the end is known
    const noOutcome = await takeLock(repo, 'T-B-builder-3', { owner: 'run-role T-B-builder-3', pid: 4242 });
    if (noOutcome.kind !== 'taken') throw new Error(noOutcome.kind);
    const endsWithoutOutcome = async (): Promise<void> => {
      await writeFile(path, 'Role: builder\nStarted: s\nEnded: e\n\n# Run T-B-builder-3\n');
      await releaseLock(repo, 'T-B-builder-3', noOutcome.token);
    };
    const unknownOutcome = await stopRun(repo, 'T-B-builder-3', () => undefined, { isAlive: () => true, terminate: () => { void endsWithoutOutcome(); }, pollMs: 10 });
    expect(unknownOutcome).toEqual({ exit: 1, text: 'Run record: process/output/tasks/T-B/runs/T-B-builder-3.md\nOutcome: not recorded — the record has an Ended line and no readable Outcome; whether the stop ended the run is not known.\n' });

    // a run-role that does not release its lock: stop says so after the wait, and sends nothing more
    await writeFile(path, 'Role: builder\nProvider: codex\nModel: gpt-6.1-sol\nStarted: 2026-11-30T20:04:10Z\n\n# Run T-B-builder-3\n');
    await takeLock(repo, 'T-B-builder-3', { owner: 'run-role T-B-builder-3', pid: 4242 });
    const sent: number[] = [];
    const held = await stopRun(repo, 'T-B-builder-3', () => undefined, { isAlive: () => true, terminate: (pid) => { sent.push(pid); }, waitMs: 100, pollMs: 10 });
    expect(held.exit).toBe(1);
    expect(held.text).toContain('The run lock is still held by run-role (process 4242) after 0.1 s. Nothing more was sent.');
    expect(sent).toEqual([4242]);
  });

  it('stops a running run: says what it stops, the provider process is gone, the record reads cancelled, the locks are free', async () => {
    const env = { ...process.env, PATH: `${fake}:${process.env['PATH'] ?? ''}`, FAKE_PROVIDER_DIR: fake };
    const cli = (...a: string[]): string[] => ['--import', 'tsx', join(asdlcRoot, 'src/cli/asdlc.ts'), ...a, '--root', repo];
    const runRole = spawn(process.execPath, cli('run-role', '--role', 'builder', '--task', 'T-B', '--purpose', 'implement'), { cwd: asdlcRoot, env, stdio: 'ignore' });
    const exited = new Promise<number | null>((r) => runRole.on('exit', (code) => r(code)));
    await waitFor(() => exists(join(fake, 'started')), 20_000, 'the fake provider');
    const provider = Number(await readFile(join(fake, 'started'), 'utf-8'));
    expect(processIsAlive(provider)).toBe(true);

    const { stdout } = await execFile(process.execPath, cli('stop', 'T-B-builder-1'), { cwd: asdlcRoot, env }); // rejects on a non-zero exit
    expect(stdout).toMatch(new RegExp(`^Stopping run T-B-builder-1: task T-B, builder, claude / claude-opus-5-5, started \\S+\\. Sending SIGTERM to run-role \\(process ${runRole.pid}\\); it stops the provider and finishes the run record\\.\\n`));
    expect(stdout).toContain('Run record: process/output/tasks/T-B/runs/T-B-builder-1.md\nOutcome: cancelled\n');

    expect(await exited).toBe(0);
    await waitFor(async () => !processIsAlive(provider), 2_000, 'the provider to be gone');
    const record = await readFile(join(repo, 'process/output/tasks/T-B/runs/T-B-builder-1.md'), 'utf-8');
    expect(record).toMatch(/^Outcome: cancelled$/m);
    expect(record).toContain('The provider call ended: cancelled — Stopped on request: the provider was sent SIGTERM');
    expect(record).toMatch(/^run-role received a stop request at \S+ \(SIGTERM; `asdlc stop` sends it\) and stopped the provider\.$/m);
    expect(await locks()).toEqual([]);
    const status = await execFile(process.execPath, cli('lock', 'status', 'T-B-builder-1'), { cwd: asdlcRoot, env });
    expect(status.stdout).toBe('Lock T-B-builder-1: free.\n');
  }, 60_000);
});
