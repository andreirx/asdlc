/**
 * T-025, LLR-044: the reviewer's pack holds the impact set of the current candidate. `orient` delivers the file only
 * when it names the current candidate; `run-role` recomputes and writes it at every reviewer launch (not on a dry run,
 * not for other roles). The provider is a fake behind the port; everything on this side of it is the shipped code.
 */
import { execFile as execFileCallback } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { ProviderRunnerPort, RunRequest, RunResult } from '../application/ports/provider-runner.js';
import { RunStatus } from '../core/run-record.js';
import { candidateOfTask } from './candidate.js';
import { init } from './init.js';
import { orient } from './orient.js';
import { releaseLock, takeLock } from './lock.js';
import { runRole, type RunRoleOutcome } from './run-role.js';
import { writeFixtureAssignments } from './test-fixtures.js';

const execFile = promisify(execFileCallback);
const git = (cwd: string, ...args: string[]): Promise<unknown> => execFile('git', ['-C', cwd, ...args]);
const IMPACT = 'process/verification/trace/T-C-impact.md';

class FakeProvider implements ProviderRunnerPort {
  readonly sessionSupport = 'explicit-id' as const;
  readonly calls: RunRequest[] = [];
  async run(request: RunRequest): Promise<RunResult> {
    this.calls.push(request);
    return { runId: request.runId, status: RunStatus.COMPLETED, logPath: '', startedAt: '', completedAt: '', deliveryReceipt: { kind: 'legacy-live-inputs' }, outputArtifacts: [{ suggestedPath: 'out.md', type: 'provider-output', content: 'Result: approved\n\nI-1.\n' }] };
  }
}
const stdinOf = (r: RunRequest): string => (r.delivery.kind === 'legacy-live-inputs' ? r.delivery.contextText ?? '' : '');
const ran = (o: RunRoleOutcome): Extract<RunRoleOutcome, { kind: 'ran' }> => { if (o.kind !== 'ran') throw new Error(`not launched: ${JSON.stringify(o)}`); return o; };

describe('LLR-044: the impact set in the reviewer\'s pack (T-025)', () => {
  let repo = '';
  let claude: FakeProvider; let codex: FakeProvider;
  let tick = 0;
  const deps = () => ({ providers: { claude, codex }, clock: { now: () => new Date(Date.UTC(2026, 11, 1, 12, 0, tick++)).toISOString() } });
  const read = (rel: string): Promise<string> => readFile(join(repo, rel), 'utf-8');
  const write = async (rel: string, text: string): Promise<void> => { await mkdir(join(repo, rel, '..'), { recursive: true }); await writeFile(join(repo, rel), text); };
  const exists = (rel: string): Promise<boolean> => stat(join(repo, rel)).then(() => true, () => false);
  const status = (level: string): string => `State: built\nLevel: ${level}\nOwner: none\nBuilder conversation: none\nReviewer conversation: none\n\nLog:\n- proposed\n`;
  const impactNotes = async (level = 'C'): Promise<string[]> => {
    await write('process/output/tasks/T-C/status.md', status(level));
    return (await orient({ root: repo, role: 'reviewer', task: 'T-C' })).missing.filter((m) => m.selector === 'impact').map((m) => m.note);
  };

  beforeEach(async () => {
    claude = new FakeProvider(); codex = new FakeProvider();
    repo = await mkdtemp('/private/tmp/T-025-pack-');
    await git(repo, 'init', '-q'); await git(repo, 'config', 'user.email', 't@example.com'); await git(repo, 'config', 'user.name', 't');
    await init(repo);
    await writeFixtureAssignments(repo);
    await write('src/a/x.ts', 'export const settleLedgerEntry = 1;\n');
    await write('process/output/tasks/T-C/task.md', '# T-C\n\nHLR: HLR-000\nFiles: src/a/\n\nAcceptance: x is 2.\n');
    await write('process/output/tasks/T-C/status.md', status('C'));
    await git(repo, 'add', '-A'); await git(repo, 'commit', '-q', '-m', 'base');
  });
  afterEach(async () => { await rm(repo, { recursive: true, force: true }); });

  it('orient: not found, current, stale, no readable Candidate; at level D no impact item and no impact note', async () => {
    const c = await candidateOfTask(repo, 'T-C', ['src/a/']);
    if (c.kind !== 'known') throw new Error(c.reason);
    expect(await impactNotes()).toEqual([`${IMPACT} not found — \`asdlc impact --task T-C\` writes it (run-role writes it when it launches a reviewer)`]);
    await write(IMPACT, `Candidate: ${c.candidate}\nItems: 0\n\n# Impact set — T-C\n`);
    const pack = await orient({ root: repo, role: 'reviewer', task: 'T-C' });
    expect(pack.files.filter((f) => f.selector === 'impact').map((f) => f.path)).toEqual([IMPACT]);
    expect(await impactNotes()).toEqual([`${IMPACT} is delivered as last written; it is recomputed at each reviewer launch by run-role, or by \`asdlc impact --task T-C\``]);
    await write(IMPACT, 'Candidate: 0123+4567\nItems: 0\n');
    expect(await impactNotes()).toEqual([`${IMPACT} names candidate 0123+4567; the current candidate is ${c.candidate} — not delivered (stale); \`asdlc impact --task T-C\` rewrites it`]);
    await write(IMPACT, '# Impact set — no header\n');
    expect(await impactNotes()).toEqual([`${IMPACT} gives no readable Candidate — not delivered (→ \`asdlc impact --task T-C\`)`]);
    expect(await impactNotes('D')).toEqual([]);
    expect((await orient({ root: repo, role: 'reviewer', task: 'T-C' })).files.some((f) => f.selector === 'impact')).toBe(false);
  });

  it('run-role: written at every reviewer launch, an out-of-scope change under the same candidate included; the same bytes when nothing changed', async () => {
    ran(await runRole({ root: repo, role: 'builder', task: 'T-C', purpose: 'implement' }, deps()));
    const builderRecord = await read('process/output/tasks/T-C/runs/T-C-builder-1.md');
    const x = /^Candidate: (\S+)$/m.exec(builderRecord)![1]!;
    const first = ran(await runRole({ root: repo, role: 'reviewer', task: 'T-C' }, deps()));
    const text1 = await read(IMPACT);
    expect(text1).toMatch(new RegExp(`^Candidate: ${x.replace('+', '\\+')}$`, 'm'));
    expect(await read(first.runRecord)).toMatch(/^Impact set written: process\/verification\/trace\/T-C-impact\.md \(\d+ items\)\.$/m);
    expect(stdinOf(codex.calls[0]!)).toContain(`=== ${IMPACT} (sha256:`);
    // an untracked source file outside Files: the candidate stays X, the impact set changes
    await write('src/b/y.ts', 'export const y = 2;\n');
    ran(await runRole({ root: repo, role: 'reviewer', task: 'T-C', again: true }, deps()));
    const text2 = await read(IMPACT);
    expect(text2).toMatch(new RegExp(`^Candidate: ${x.replace('+', '\\+')}$`, 'm'));
    expect(text2).toContain('- src/b/y.ts — source file, module src/b');
    expect(text2).toMatch(/touched module src\/b: /);
    expect(stdinOf(codex.calls[1]!)).toContain('- src/b/y.ts — source file, module src/b');
    // nothing changed: the same bytes
    ran(await runRole({ root: repo, role: 'reviewer', task: 'T-C', again: true }, deps()));
    expect(await read(IMPACT)).toBe(text2);
  });

  it('run-role: a dry run, a builder launch and a trace-verifier launch write no impact file', async () => {
    const dry = await runRole({ root: repo, role: 'reviewer', task: 'T-C', dryRun: true }, deps());
    expect(dry.kind).toBe('dry-run');
    if (dry.kind === 'dry-run') expect(dry.text).toContain('Impact set: not written (dry run)');
    expect(await exists(IMPACT)).toBe(false);
    ran(await runRole({ root: repo, role: 'builder', task: 'T-C', purpose: 'implement' }, deps()));
    expect(await exists(IMPACT)).toBe(false);
    await runRole({ root: repo, role: 'trace-verifier', task: 'T-C' }, deps());
    expect(await exists(IMPACT)).toBe(false);
  });

  it('R-T-025-1 change 5: a task.md with no Files line launches no reviewer (the candidate is unknown, as orient and impact read it)', async () => {
    await write('process/output/tasks/T-C/task.md', '# T-C\n\nHLR: HLR-000\n\nAcceptance: x is 2.\n');
    const o = await runRole({ root: repo, role: 'reviewer', task: 'T-C' }, deps());
    expect(o).toMatchObject({ kind: 'not-launched', reason: expect.stringContaining('no readable Files') });
    expect(codex.calls).toHaveLength(0);
    expect(await exists(IMPACT)).toBe(false);
  });

  it('R-T-025-1 change 5: when the next run\'s lock is held and no launch record exists, the request is locked and the impact file is left as it was', async () => {
    await write(IMPACT, 'the impact file of an earlier launch\n');
    const l = await takeLock(repo, 'T-C-reviewer-1', { owner: 'a run-role that stopped before its launch record', lengthMs: 60_000 });
    if (l.kind !== 'taken') throw new Error('fixture lock not taken');
    const o = await runRole({ root: repo, role: 'reviewer', task: 'T-C' }, deps());
    expect(o).toMatchObject({ kind: 'not-launched', reason: expect.stringContaining('the impact set is not written') });
    expect(await read(IMPACT)).toBe('the impact file of an earlier launch\n');
    expect(codex.calls).toHaveLength(0);
    await releaseLock(repo, 'T-C-reviewer-1', l.token);
  });

  it('R-T-025-1 change 4 (F-033): a completed review asked again without --again is "already completed": one provider call, the impact file unchanged', async () => {
    // the change shares an identifier ("impact") with the reviewer's own run record (its accounting row names the impact file)
    await write('src/a/x.ts', 'export const impact = 2;\n');
    ran(await runRole({ root: repo, role: 'builder', task: 'T-C', purpose: 'implement' }, deps()));
    ran(await runRole({ root: repo, role: 'reviewer', task: 'T-C' }, deps()));
    const before = await read(IMPACT);
    const again = await runRole({ root: repo, role: 'reviewer', task: 'T-C' }, deps());
    expect(again).toMatchObject({ kind: 'not-launched', reason: expect.stringContaining('already completed') });
    expect(codex.calls).toHaveLength(1);
    expect(await read(IMPACT)).toBe(before);
  });

  it('R-T-025-2 change 1: when the impact set cannot be refreshed, no reviewer is launched and the earlier file is left as it was', async () => {
    ran(await runRole({ root: repo, role: 'builder', task: 'T-C', purpose: 'implement' }, deps()));
    ran(await runRole({ root: repo, role: 'reviewer', task: 'T-C' }, deps()));
    // the earlier file names the current candidate; an out-of-scope change makes it stale; the destination is a link
    const earlier = await read(IMPACT);
    await write('process/verification/old-impact.md', earlier);
    await rm(join(repo, IMPACT));
    await symlink(join(repo, 'process/verification/old-impact.md'), join(repo, IMPACT));
    await write('src/b/y.ts', 'export const y = 2;\n');
    const o = await runRole({ root: repo, role: 'reviewer', task: 'T-C' }, deps());
    expect(o).toMatchObject({ kind: 'not-launched', reason: expect.stringContaining('the impact set could not be refreshed') });
    expect(o.kind === 'not-launched' ? o.reason : '').not.toContain('already completed');
    expect(codex.calls).toHaveLength(1);
    expect(await read('process/verification/old-impact.md')).toBe(earlier);
    // the same with --again: still refused, still one provider call
    expect(await runRole({ root: repo, role: 'reviewer', task: 'T-C', again: true }, deps())).toMatchObject({ kind: 'not-launched' });
    expect(codex.calls).toHaveLength(1);
  });
});

