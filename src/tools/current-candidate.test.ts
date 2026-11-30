/**
 * T-010: a task's current candidate is the one its newest finished builder run recorded (LLR-018), on temporary
 * repositories with a fake provider behind the provider port. The first case is the task's exit criterion: task B
 * changes a file in task A's `Files` after A's review; A's review still reads current in the gate, and the line about
 * the moved tree is printed.
 */
import { execFile as execFileCallback } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { ProviderRunnerPort, RunRequest, RunResult } from '../application/ports/provider-runner.js';
import { newestFinishedBuilderCandidate } from '../core/candidate.js';
import { RunStatus } from '../core/run-record.js';
import { candidateOfTask, type TaskCandidate } from './candidate.js';
import { runGate } from './gate.js';
import { init } from './init.js';
import { runRole, type RunRoleOutcome } from './run-role.js';
import { writeFixtureAssignments } from './test-fixtures.js';

const execFile = promisify(execFileCallback);

class FakeProvider implements ProviderRunnerPort {
  readonly sessionSupport = 'explicit-id' as const;
  readonly calls: RunRequest[] = [];
  behave: (request: RunRequest) => Promise<string> = async () => 'done';
  async run(request: RunRequest): Promise<RunResult> {
    this.calls.push(request);
    const text = await this.behave(request);
    return {
      runId: request.runId, status: RunStatus.COMPLETED, logPath: '', startedAt: '', completedAt: '', deliveryReceipt: { kind: 'legacy-live-inputs' },
      outputArtifacts: [{ suggestedPath: 'out.md', type: 'provider-output', content: text }],
    };
  }
}
const stdinOf = (r: RunRequest): string => (r.delivery.kind === 'legacy-live-inputs' ? r.delivery.contextText ?? '' : '');
const ran = (o: RunRoleOutcome): Extract<RunRoleOutcome, { kind: 'ran' }> => { if (o.kind !== 'ran') throw new Error(`not launched: ${JSON.stringify(o)}`); return o; };
const known = (c: TaskCandidate): Extract<TaskCandidate, { kind: 'known' }> => { if (c.kind !== 'known') throw new Error(c.reason); return c; };
const NOW = (): string => '2026-11-30T12:00:00.000Z';
const moved = (runId: string, tree: string): string => `The working tree has moved on since builder run ${runId}: its candidate is now ${tree}.`;

describe('newestFinishedBuilderCandidate (LLR-018, pure)', () => {
  const run = (n: number, lines: string): { name: string; text: string } => ({ name: `T-A-builder-${n}.md`, text: `Role: builder\n${lines}\n# Run\n` });
  it('takes the highest finished run number, numerically; passes over a run with no Ended; ignores other roles and tasks', () => {
    expect(newestFinishedBuilderCandidate('T-A', [])).toEqual({ kind: 'none' });
    expect(newestFinishedBuilderCandidate('T-A', [
      run(2, 'Ended: e\nCandidate: c2'), run(10, 'Ended: e\nCandidate: c10'), run(11, 'Candidate: c11'),
      { name: 'T-A-reviewer-12.md', text: 'Ended: e\nCandidate: r12\n' }, { name: 'T-AB-builder-13.md', text: 'Ended: e\nCandidate: x\n' },
    ])).toEqual({ kind: 'recorded', runId: 'T-A-builder-10', candidate: 'c10' });
    expect(newestFinishedBuilderCandidate('T-A', [run(1, 'Candidate: c1')])).toEqual({ kind: 'none' });
  });
  it('a newest finished run with no readable Candidate is unreadable; an older one is not used', () => {
    expect(newestFinishedBuilderCandidate('T-A', [run(1, 'Ended: e\nCandidate: c1'), run(2, 'Ended: e')])).toEqual({ kind: 'unreadable', runId: 'T-A-builder-2' });
  });
});

describe('a task\'s current candidate is its newest finished builder run\'s (T-010)', () => {
  let repo = '';
  let claude: FakeProvider; let codex: FakeProvider;
  let tick = 0;
  const deps = () => ({ providers: { claude, codex }, clock: { now: () => new Date(Date.UTC(2026, 10, 30, 12, 0, tick++)).toISOString() } });
  const git = async (...args: string[]): Promise<string> => (await execFile('git', ['-C', repo, ...args])).stdout;
  const read = (rel: string): Promise<string> => readFile(join(repo, rel), 'utf-8');
  const write = async (rel: string, text: string): Promise<void> => { await mkdir(join(repo, rel, '..'), { recursive: true }); await writeFile(join(repo, rel), text); };
  const status = (t: string): string => `process/output/tasks/${t}/status.md`;
  const setState = async (t: string, state: string): Promise<void> => write(status(t), (await read(status(t))).replace(/^State: .*$/m, `State: ${state}`));
  const tree = async (t: string): Promise<string> => known(await candidateOfTask(repo, t, ['src/'])).candidate;
  const gate = (t: string) => runGate({ root: repo, task: t, enforce: false, now: NOW });
  /** A builder run of `t` that writes `text` into `src/a.ts`. */
  const build = async (t: string, text: string, again = false) => {
    claude.behave = async () => { await write('src/a.ts', text); return 'built'; };
    return ran(await runRole({ root: repo, role: 'builder', task: t, purpose: 'implement', again }, deps()));
  };

  beforeEach(async () => {
    claude = new FakeProvider(); codex = new FakeProvider();
    repo = await mkdtemp('/private/tmp/T-010-current-');
    await execFile('git', ['-C', repo, 'init', '-q']);
    await git('config', 'user.email', 't@example.com'); await git('config', 'user.name', 't');
    await init(repo);
    await writeFixtureAssignments(repo);
    await write('src/a.ts', 'export const a = 1;\n');
    for (const t of ['T-A', 'T-B']) {
      await write(`process/output/tasks/${t}/task.md`, `# ${t}\n\nHLR: HLR-000\nFiles: src/\nMust not change: process/input/\n\nAcceptance: a changes.\n`);
      await write(status(t), 'State: specified\nLevel: C\nOwner: none\nBuilder conversation: none\nReviewer conversation: none\n\nLog:\n- proposed\n');
    }
    await git('add', '-A'); await git('commit', '-q', '-m', 'base');
  });
  afterEach(async () => { await rm(repo, { recursive: true, force: true }); });

  it('exit criterion: task B changes a file in A\'s Files after A\'s review; A\'s review still reads current, and the moved tree is said', async () => {
    const a = await build('T-A', 'export const a = 2;\n');
    const x = a.candidate!;
    await setState('T-A', 'built');
    // A's reviewer is told the recorded candidate; the tree equals it, so no moved-tree line.
    codex.behave = async () => `Result: approved\nCandidate: ${x}\n\nApproved.\n`;
    const reviewed = ran(await runRole({ root: repo, role: 'reviewer', task: 'T-A' }, deps()));
    const told = stdinOf(codex.calls[0]!);
    expect(told).toContain(`Candidate: ${x} (recorded by builder run T-A-builder-1)`);
    expect(told).toContain('the working tree is the candidate');
    expect(told).not.toContain('moved on');
    expect(reviewed.candidate).toBe(x);
    expect(reviewed.placed).toBe('process/verification/reviews/R-T-A-1.md');
    await setState('T-A', 'reviewed');
    const before = await gate('T-A');
    expect(before.result?.treeLine).toBeUndefined();
    expect(before.text).toContain(`current candidate ${x} (builder run T-A-builder-1)\n\n## Checks`);

    // Task B's builder changes src/a.ts, in A's Files.
    await build('T-B', 'export const a = 3;\n');
    const now = await tree('T-A');
    expect(now).not.toBe(x);
    const g = await gate('T-A');
    expect(g.result?.candidate).toBe(x);
    expect(g.result?.checks.find((c) => c.name === 'review')).toMatchObject({ result: 'pass', detail: 'process/verification/reviews/R-T-A-1.md: Result approved, current candidate, newest' });
    expect(g.result?.stale).toEqual([]);
    // The fixture has no LLR, report or run evidence: those are findings of their own. None concerns the review or the tree.
    expect(g.result?.findings.map((f) => f.id).filter((id) => /review|independence|candidate/.test(id))).toEqual([]);
    expect(g.result?.warnings).toEqual([]);
    expect(g.result?.treeLine).toBe(moved('T-A-builder-1', now));
    expect(g.text).toContain(`current candidate ${x} (builder run T-A-builder-1)\n${moved('T-A-builder-1', now)}\n`);
    // run-role says the same to a reviewer of A, in a dry run and in a launched run's context and record.
    const dry = await runRole({ root: repo, role: 'reviewer', task: 'T-A', again: true, dryRun: true }, deps());
    if (dry.kind !== 'dry-run') throw new Error(JSON.stringify(dry));
    expect(dry.text).toContain(`Candidate: ${x} (recorded by builder run T-A-builder-1).\n${moved('T-A-builder-1', now)}\n`);
    codex.behave = async () => `Result: approved\nCandidate: ${x}\n\nStill approved.\n`;
    const again = ran(await runRole({ root: repo, role: 'reviewer', task: 'T-A', again: true }, deps()));
    expect(stdinOf(codex.calls[1]!)).toContain(moved('T-A-builder-1', now));
    expect(stdinOf(codex.calls[1]!)).not.toContain('the working tree is the candidate');
    expect(again.candidate).toBe(x);
    expect(await read(again.runRecord)).toContain(`Candidate: ${x}\n`);
    expect(await read(again.runRecord)).toContain(moved('T-A-builder-1', now));
  });

  it('a second finished builder run of A records Y: the review naming X is stale, and the reviewer is told Y', async () => {
    const x = (await build('T-A', 'export const a = 2;\n')).candidate!;
    await write('process/verification/reviews/R-T-A-1.md', `Result: approved\nCandidate: ${x}\n\nApproved.\n`);
    const y = (await build('T-A', 'export const a = 4;\n', true)).candidate!;
    expect(y).not.toBe(x);
    await setState('T-A', 'built');
    const g = await gate('T-A');
    expect(g.result?.candidate).toBe(y);
    expect(g.result?.stale).toEqual([`process/verification/reviews/R-T-A-1.md (names ${x})`]);
    ran(await runRole({ root: repo, role: 'reviewer', task: 'T-A' }, deps()));
    expect(stdinOf(codex.calls[0]!)).toContain(`Candidate: ${y} (recorded by builder run T-A-builder-2)`);
  });

  it('a builder run with no Ended, newer than a finished one: the finished one\'s candidate is current', async () => {
    const x = (await build('T-A', 'export const a = 2;\n')).candidate!;
    await write('src/a.ts', 'export const a = 5;\n'); // an interrupted run's edits
    await write('process/output/tasks/T-A/runs/T-A-builder-2.md', 'Role: builder\nStarted: 2026-11-30T12:30:00.000Z\n\n# Run T-A-builder-2\n');
    const g = await gate('T-A');
    expect(g.result?.candidate).toBe(x);
    expect(g.result?.candidateSource).toBe('builder run T-A-builder-1');
    expect(g.result?.treeLine).toBe(moved('T-A-builder-1', await tree('T-A')));
  });

  it('a task with no builder run record: the current candidate follows the tree, with no moved-tree line', async () => {
    await write('src/a.ts', 'export const a = 2;\n');
    const g = await gate('T-A');
    expect(g.result?.candidate).toBe(await tree('T-A'));
    expect(g.result?.candidateSource).toBe('working tree');
    expect(g.text).toContain(`current candidate ${await tree('T-A')} (working tree)\n\n`);
    await write('src/a.ts', 'export const a = 3;\n');
    const h = await gate('T-A');
    expect(h.result?.candidate).toBe(await tree('T-A'));
    expect(h.result?.candidate).not.toBe(g.result?.candidate);
    expect(h.result?.treeLine).toBeUndefined();
    expect(h.text).not.toContain('moved on');
    ran(await runRole({ root: repo, role: 'reviewer', task: 'T-A' }, deps()));
    expect(stdinOf(codex.calls[0]!)).toContain(`Candidate: ${await tree('T-A')} (computed from the working tree at launch)`);
    expect(stdinOf(codex.calls[0]!)).toContain('the working tree is the candidate');
  });

  it('the newest finished builder run has no Candidate: the current candidate is unknown, the older one is not used, no reviewer is launched', async () => {
    const x = (await build('T-A', 'export const a = 2;\n')).candidate!;
    await write('process/verification/reviews/R-T-A-1.md', `Result: approved\nCandidate: ${x}\n\nApproved.\n`);
    await write('process/output/tasks/T-A/runs/T-A-builder-2.md', 'Role: builder\nStarted: 2026-11-30T12:30:00.000Z\nEnded: 2026-11-30T12:40:00.000Z\nOutcome: completed\n\n# Run T-A-builder-2\n');
    await setState('T-A', 'reviewed');
    const g = await gate('T-A');
    expect(g.result?.candidate).toBeUndefined();
    expect(g.result?.checks.find((c) => c.name === 'review')).toMatchObject({ result: 'unknown', detail: 'the current candidate is unknown: the newest finished builder run, T-A-builder-2, has no readable Candidate' });
    expect(g.result?.unknown).toContainEqual({ record: 'process/output/tasks/T-A/runs/T-A-builder-2.md', key: 'Candidate' });
    const r = await runRole({ root: repo, role: 'reviewer', task: 'T-A' }, deps());
    expect(r).toEqual({ kind: 'not-launched', reason: 'the newest finished builder run, T-A-builder-2, has no readable Candidate (process/output/tasks/T-A/runs): the current candidate is unknown, so no reviewer is launched' });
    expect(codex.calls).toHaveLength(0);
  });

  it('a blank Start commit line after a builder run: the gate\'s warning concerns the working tree\'s candidate only', async () => {
    const x = (await build('T-A', 'export const a = 2;\n')).candidate!;
    await write(status('T-A'), (await read(status('T-A'))).replace(/^Start commit: .*$/m, 'Start commit:'));
    const g = await gate('T-A');
    expect(g.result?.candidate).toBe(x);
    expect(g.result?.warnings).toEqual([`status.md has a Start commit line with an empty value, read as not recorded (${status('T-A')}): the working tree's candidate's baseline is HEAD`]);
  });
});
