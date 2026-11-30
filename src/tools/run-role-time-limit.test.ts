/**
 * T-009: the run time limit is a point to check progress, not a kill (LLR-022, LLR-023), and a stop request ends a
 * run `cancelled` (LLR-024, the run-role half). A fake provider stands behind the port, as in run-role.test.ts; the
 * real-process stop is in stop.test.ts.
 */
import { execFile as execFileCallback } from 'node:child_process';
import { appendFile, chmod, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { ProviderRunnerPort, RunRequest, RunResult } from '../application/ports/provider-runner.js';
import type { ActivityEvent } from '../core/activity.js';
import { activityRelPath } from '../core/layout.js';
import { accountingOf, pastLimitNotice, RunStatus } from '../core/run-record.js';
import { init } from './init.js';
import { pastLimitNoticeOfLock, readLock, renderLockStatus, takeLock } from './lock.js';
import { runRole, type RunRoleOutcome } from './run-role.js';
import { FIXTURE_ASSIGNMENTS, writeFixtureAssignments } from './test-fixtures.js';

const execFile = promisify(execFileCallback);
const git = (cwd: string, ...args: string[]): Promise<unknown> => execFile('git', ['-C', cwd, ...args]);
const exists = (p: string): Promise<boolean> => stat(p).then(() => true).catch(() => false);
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const ran = (o: RunRoleOutcome): Extract<RunRoleOutcome, { kind: 'ran' }> => { if (o.kind !== 'ran') throw new Error(`not launched: ${JSON.stringify(o)}`); return o; };

class FakeProvider implements ProviderRunnerPort {
  readonly calls: RunRequest[] = [];
  behave: (request: RunRequest) => Promise<RunStatus> = async () => RunStatus.COMPLETED;
  async run(request: RunRequest): Promise<RunResult> {
    this.calls.push(request);
    const status = await this.behave(request);
    return {
      runId: request.runId, status, logPath: '', startedAt: '', completedAt: '', deliveryReceipt: { kind: 'legacy-live-inputs' },
      outputArtifacts: status === RunStatus.COMPLETED ? [{ suggestedPath: 'out.md', type: 'provider-output', content: 'done' }] : [],
      ...(status === RunStatus.CANCELLED ? { error: 'Stopped on request: the provider was sent SIGTERM (SIGKILL after the grace period)' } : {}),
    };
  }
}

const ev = (runId: string, at: string, kind: ActivityEvent['kind'], rest: Partial<ActivityEvent> = {}): ActivityEvent =>
  ({ at, runId, taskId: 'T-B', role: 'builder', provider: 'claude', kind, ...rest });

describe('run-role: the time limit (T-009)', () => {
  let repo = '';
  let claude: FakeProvider;
  let tick = 0;
  const clock = { now: () => new Date(Date.UTC(2026, 10, 30, 12, 0, tick++)).toISOString() };
  const args = { root: '', role: 'builder' as const, task: 'T-B', purpose: 'implement' as const };
  const read = (rel: string): Promise<string> => readFile(join(repo, rel), 'utf-8');
  const record = (): Promise<string> => read('process/output/tasks/T-B/runs/T-B-builder-1.md');
  const writeEvents = async (runId: string, events: ActivityEvent[]): Promise<void> => {
    await mkdir(join(repo, 'process/.local/activity'), { recursive: true });
    for (const e of events) await appendFile(join(repo, activityRelPath(runId)), `${JSON.stringify(e)}\n`);
  };
  const assignments = (timeouts: string | undefined): Promise<void> =>
    writeFile(join(repo, 'process/input/assignments.md'), `${FIXTURE_ASSIGNMENTS}${timeouts === undefined ? '' : `\n${timeouts}\n`}`);

  beforeEach(async () => {
    claude = new FakeProvider();
    repo = await mkdtemp('/private/tmp/T-009-limit-');
    await git(repo, 'init', '-q'); await git(repo, 'config', 'user.email', 't@example.com'); await git(repo, 'config', 'user.name', 't');
    await init(repo);
    await writeFixtureAssignments(repo);
    await mkdir(join(repo, 'src'));
    await writeFile(join(repo, 'src/orders.ts'), 'export const one = 1;\n');
    await mkdir(join(repo, 'process/output/tasks/T-B'), { recursive: true });
    await writeFile(join(repo, 'process/output/tasks/T-B/task.md'), '# T-B\n\nFiles: src/\n\nAcceptance: built.\n');
    await writeFile(join(repo, 'process/output/tasks/T-B/status.md'), 'State: specified\nLevel: C\nOwner: none\nBuilder conversation: none\n\nLog:\n- proposed\n');
    await git(repo, 'add', '-A'); await git(repo, 'commit', '-q', '-m', 'base');
  });
  afterEach(async () => { await rm(repo, { recursive: true, force: true }); });

  it('the exit (LLR-023): a provider past a short limit is not stopped, the record and lock status show the notice, it ends completed', async () => {
    let during = '';
    let status = '';
    claude.behave = async (request) => {
      await writeEvents(request.runId, [
        ev(request.runId, '2026-11-30T12:00:01.000Z', 'run-start', { detail: 'mode edit' }),
        ev(request.runId, '2026-11-30T12:00:02.000Z', 'read', { tool: 'Read', path: 'src/orders.ts' }),
        ev(request.runId, '2026-11-30T12:00:03.000Z', 'edit', { tool: 'Edit', path: 'src/orders.ts' }),
        ev(request.runId, '2026-11-30T12:00:04.000Z', 'exec', { tool: 'Bash', command: 'npm test -- orders' }),
      ]);
      await sleep(450); // past the 100 ms limit and past at least one renewal (every 100 ms)
      during = await record();
      status = renderLockStatus(request.runId, await readLock(repo, request.runId), Date.now(), await pastLimitNoticeOfLock(repo, await readLock(repo, request.runId)));
      await sleep(150);
      await writeFile(join(repo, 'src/late.ts'), 'export const late = 1;\n'); // the provider was not stopped
      return RunStatus.COMPLETED;
    };
    const out = ran(await runRole({ ...args, root: repo }, { providers: { claude }, clock, timeLimitMs: 100, leaseMs: 300 }));

    expect(claude.calls[0]!.timeout).toBeUndefined(); // D-2: no deadline is given to the adapter
    expect(during).not.toMatch(/^Ended:/m);
    expect(during).toContain('Time limit: 100 ms, given by the caller of run-role (not read from assignments.md).');
    expect(during).toMatch(/^Past its time limit: this run passed its limit of 100 ms at \S+ and is still running\. It was not stopped\./m);
    expect(during).toMatch(/^Newest activity \(as of \S+, from process\/\.local\/activity\/T-B-builder-1\.ndjson\):$/m);
    const listed = during.split('\n').filter((l) => /^- \d\d:\d\d:\d\d /.test(l));
    expect(listed).toEqual(['- 12:00:04 exec npm test -- orders', '- 12:00:03 edit src/orders.ts', '- 12:00:02 read src/orders.ts']);
    expect(during).toContain('To stop it: asdlc stop T-B-builder-1');
    // the paragraph sits between the launch sentence and the accounting, which stays readable
    expect(during.indexOf('has not ended')).toBeLessThan(during.indexOf('Past its time limit'));
    expect(during.indexOf('To stop it')).toBeLessThan(during.indexOf('```csv'));
    // lock status: today's line, then the paragraph as the record holds it
    expect(status).toMatch(/^Lock T-B-builder-1: held by run-role T-B-builder-1, process \d+ \(alive\), expires /);
    expect(status).toContain('Past its time limit: this run passed its limit of 100 ms');
    expect(status).toContain('- 12:00:04 exec npm test -- orders\n- 12:00:03 edit src/orders.ts\n- 12:00:02 read src/orders.ts\nTo stop it: asdlc stop T-B-builder-1\n');

    expect(out.status).toBe(RunStatus.COMPLETED);
    const done = await record();
    expect(done).toMatch(/^Outcome: completed$/m);
    expect(done).toMatch(/^This run passed its time limit of 100 ms at \S+; it was not stopped\.$/m);
    expect(done).not.toContain('Newest activity');
    expect(done).not.toContain('Past its time limit:');
    expect(await exists(join(repo, 'src/late.ts'))).toBe(true);
    expect(accountingOf(done)).toBe(accountingOf(during));
    // lock status after the end: the lock is free, no paragraph
    expect(renderLockStatus('T-B-builder-1', await readLock(repo, 'T-B-builder-1'))).toBe('Lock T-B-builder-1: free.\n');
  });

  it('a run that ends before its limit has no notice and no past-limit line (LLR-023)', async () => {
    claude.behave = async () => { await sleep(20); return RunStatus.COMPLETED; };
    ran(await runRole({ ...args, root: repo }, { providers: { claude }, clock, timeLimitMs: 100, leaseMs: 300 }));
    await sleep(150); // a late limit timer would show here
    const done = await record();
    expect(done).toMatch(/^Outcome: completed$/m);
    expect(done).not.toContain('Past its time limit');
    expect(done).not.toContain('passed its time limit');
  });

  it('an event whose text opens a csv fence does not break the accounting (LLR-023)', async () => {
    let during = '';
    claude.behave = async (request) => {
      await writeEvents(request.runId, [ev(request.runId, '2026-11-30T12:00:02.000Z', 'say', { text: '```csv\nrole,task\nbuilder,T-B\n```' })]);
      await sleep(300);
      during = await record();
      return RunStatus.COMPLETED;
    };
    ran(await runRole({ ...args, root: repo }, { providers: { claude }, clock, timeLimitMs: 100, leaseMs: 300 }));
    expect(during).toContain('- 12:00:02 say ```csv\n');
    expect(accountingOf(during)).toBe(accountingOf(await record()));
    expect(accountingOf(during)).toMatch(/^role,task,purpose,selector,path,bytes,sha256\n/);
  });

  it('no activity log, or one with no event but run-start: the notice says so (LLR-023)', async () => {
    let none = '';
    claude.behave = async () => { await sleep(250); none = await record(); return RunStatus.COMPLETED; };
    ran(await runRole({ ...args, root: repo }, { providers: { claude }, clock, timeLimitMs: 100, leaseMs: 300 }));
    expect(none).toContain('No activity log at process/.local/activity/T-B-builder-1.ndjson.');

    let quiet = '';
    claude.behave = async (request) => {
      await writeEvents(request.runId, [ev(request.runId, '2026-11-30T12:00:01.000Z', 'run-start')]);
      await sleep(250); quiet = await read(`process/output/tasks/T-B/runs/${request.runId}.md`); return RunStatus.COMPLETED;
    };
    ran(await runRole({ ...args, root: repo, again: true }, { providers: { claude }, clock, timeLimitMs: 100, leaseMs: 300 }));
    expect(quiet).toMatch(/No activity recorded since the run started at \S+ \(this provider writes no events, or it has printed nothing\)\./);
  });

  it('LLR-022: the limit is the first value of the Timeouts sentence; 20 min when it cannot be read, and the role is still launched', async () => {
    const dry = async (): Promise<string> => { const o = await runRole({ ...args, root: repo, dryRun: true }, { providers: { claude }, clock }); if (o.kind !== 'dry-run') throw new Error(o.kind); return o.text; };
    await assignments('Timeouts: 30 min per run; 120 min for tasks with long proofs (state it in the task record).');
    expect(await dry()).toContain('Time limit: 30 min, from the Timeouts sentence of process/input/assignments.md.');
    await assignments('  timeouts:   45 minutes');
    expect(await dry()).toContain('Time limit: 45 min, from the Timeouts sentence of process/input/assignments.md.');
    await assignments('Timeouts: none set yet');
    expect(await dry()).toContain('assignments.md gives no readable time limit; 20 min (PROCESS.md §11) is used.');
    await assignments(undefined);
    expect(await dry()).toContain('assignments.md gives no readable time limit; 20 min (PROCESS.md §11) is used.');
    // a real run: the role is launched, the record carries the line, the adapter gets no deadline
    const out = ran(await runRole({ ...args, root: repo }, { providers: { claude }, clock }));
    expect(out.status).toBe(RunStatus.COMPLETED);
    expect(await record()).toContain('assignments.md gives no readable time limit; 20 min (PROCESS.md §11) is used.');
    expect(claude.calls[0]!.timeout).toBeUndefined();
  });

  it('the notice quotes the owner\'s whole sentence when the limit came from assignments.md (LLR-022 D-1, LLR-023)', () => {
    // A limit read from the file is whole minutes, too long to wait for in a test: the paragraph is checked as rendered.
    const text = pastLimitNotice({ runId: 'T-B-builder-1', limitMs: 30 * 60_000, source: { kind: 'assignments', sentence: 'Timeouts: 30 min per run; 120 min for tasks with long proofs (state it in the task record).' }, started: 's', passedAt: 'p', asOf: 'a', activity: { kind: 'events', events: [] } });
    expect(text).toBe('Past its time limit: this run passed its limit of 30 min at p and is still running. It was not stopped. The owner\'s sentence: "Timeouts: 30 min per run; 120 min for tasks with long proofs (state it in the task record)."\n'
      + 'No activity recorded since the run started at s (this provider writes no events, or it has printed nothing).\n'
      + 'To stop it: asdlc stop T-B-builder-1\n');
  });

  it('LLR-024: a stop request ends the call cancelled, the record says so, and both locks are free afterwards', async () => {
    const stop = new AbortController();
    const running: boolean[] = [];
    claude.behave = (request) => new Promise((resolve) => {
      request.stop?.addEventListener('abort', () => resolve(RunStatus.CANCELLED), { once: true });
      setTimeout(() => stop.abort(), 50);
    });
    const out = ran(await runRole({ ...args, root: repo }, { providers: { claude }, clock, stop: { signal: stop.signal, running: (yes) => running.push(yes) } }));
    expect(claude.calls[0]!.stop).toBe(stop.signal);
    expect(running).toEqual([true, false]);
    expect(out.status).toBe(RunStatus.CANCELLED);
    const done = await record();
    expect(done).toMatch(/^Outcome: cancelled$/m);
    expect(done).toMatch(/^run-role received a stop request at \S+ \(SIGTERM; `asdlc stop` sends it\) and stopped the provider\.$/m);
    expect(await readLock(repo, 'T-B-builder-1')).toBeUndefined();
    expect(await readLock(repo, 'worktree')).toBeUndefined();
    // a stopped run is ended: the same command launches a new run, it does not repeat this one
    claude.behave = async () => RunStatus.COMPLETED;
    expect(ran(await runRole({ ...args, root: repo }, { providers: { claude }, clock })).runId).toBe('T-B-builder-2');
  });

  it('lock status adds no notice for a lock not held by run-role, or for a run whose record has Ended (LLR-023)', async () => {
    await takeLock(repo, 'T-B', { owner: 'manager session' });
    expect(await pastLimitNoticeOfLock(repo, await readLock(repo, 'T-B'))).toBeUndefined();
    await mkdir(join(repo, 'process/output/tasks/T-B/runs'), { recursive: true });
    const paragraph = 'Past its time limit: this run passed its limit of 30 min at x and is still running. It was not stopped.\nTo stop it: asdlc stop T-B-builder-9\n';
    await writeFile(join(repo, 'process/output/tasks/T-B/runs/T-B-builder-9.md'), `Role: builder\nStarted: s\nEnded: e\n\n# Run T-B-builder-9\n\n${paragraph}`);
    await takeLock(repo, 'T-B-builder-9', { owner: 'run-role T-B-builder-9' });
    expect(await pastLimitNoticeOfLock(repo, await readLock(repo, 'T-B-builder-9'))).toBeUndefined();
    await writeFile(join(repo, 'process/output/tasks/T-B/runs/T-B-builder-9.md'), `Role: builder\nStarted: s\n\n# Run T-B-builder-9\n\n${paragraph}`);
    expect(await pastLimitNoticeOfLock(repo, await readLock(repo, 'T-B-builder-9'))).toBe(paragraph);
  });

  it('the notice refresh replaces the record whole: every read while it is rewritten has the accounting; no file is left beside it (R-T-009-1 item 4)', async () => {
    const reads: string[] = [];
    claude.behave = async (request) => {
      await writeEvents(request.runId, [ev(request.runId, '2026-11-30T12:00:02.000Z', 'read', { tool: 'Read', path: 'src/orders.ts' })]);
      for (const end = Date.now() + 500; Date.now() < end;) { reads.push(await record()); await sleep(2); } // the limit passes at 50 ms; a refresh every 50 ms
      return RunStatus.COMPLETED;
    };
    ran(await runRole({ ...args, root: repo }, { providers: { claude }, clock, timeLimitMs: 50, leaseMs: 150 }));
    const accounting = accountingOf(await record());
    expect(reads.filter((r) => r.includes('Past its time limit')).length).toBeGreaterThan(5);
    for (const r of reads) expect(accountingOf(r)).toBe(accounting);
    expect(await readdir(join(repo, 'process/output/tasks/T-B/runs'))).toEqual(['T-B-builder-1.md']);
  });

  it('a run that ends while renewals are due releases its locks with no failed renewal (R-T-009-1 item 6)', async () => {
    const warned: string[] = [];
    for (let i = 0; i < 12; i++) {
      claude.behave = async () => { await sleep(40 + 3 * i); return RunStatus.COMPLETED; }; // ends near a renewal (every 50 ms)
      const out = ran(await runRole({ ...args, root: repo, again: true }, { providers: { claude }, clock, timeLimitMs: 10_000, leaseMs: 150, warn: (l) => warned.push(l) }));
      expect(await readLock(repo, out.runId)).toBeUndefined();
      expect(await readLock(repo, 'worktree')).toBeUndefined();
      expect(await read(out.runRecord)).not.toContain('Lock renewal');
    }
    expect(warned).toEqual([]);
  });

  it('a renewal that fails while the provider still runs is told to the session and kept in the record (R-T-009-1 item 6)', async () => {
    const warned: string[] = [];
    const lockDir = join(repo, 'process/.local/locks/worktree');
    claude.behave = async () => {
      await chmod(lockDir, 0o555); // the owner file can no longer be replaced: the renewal fails
      try { await sleep(200); } finally { await chmod(lockDir, 0o755); }
      return RunStatus.COMPLETED;
    };
    const out = ran(await runRole({ ...args, root: repo }, { providers: { claude }, clock, timeLimitMs: 10_000, leaseMs: 150, warn: (l) => warned.push(l) }));
    expect(out.status).toBe(RunStatus.COMPLETED);
    expect(warned.length).toBeGreaterThan(0);
    expect(warned[0]).toMatch(/^Lock renewal of worktree failed at \S+ \(.*EACCES.*\); the run goes on\. Unless a later renewal succeeds, the lock lapses one lease \(0\.15 s\) after its last renewal, and another run-role may then take it\.$/);
    expect(await read(out.runRecord)).toContain(`\n${warned[0]}\n`);
    expect(await readLock(repo, 'worktree')).toBeUndefined();
  });
});
