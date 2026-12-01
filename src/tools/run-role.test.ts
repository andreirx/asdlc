/**
 * T-003: run-role with a fake provider, on a temporary repository (LLR-001 … LLR-006, LLR-008 c/d and the
 * lock interplay of LLR-007). The fake stands behind the provider port, so everything on this side of the port is
 * the shipped code. The kill-and-restart case (LLR-008 a/b) is in run-role-restart.test.ts: it needs real processes.
 */
import { execFile as execFileCallback } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { ProviderRunnerPort, RunRequest, RunResult } from '../application/ports/provider-runner.js';
import { transcriptRelPath } from '../core/layout.js';
import { accountingOf, RunStatus } from '../core/run-record.js';
import { candidateOfTask, type TaskCandidate } from './candidate.js';
import { init } from './init.js';
import { writeFixtureAssignments } from './test-fixtures.js';
import { readLock, releaseLock, takeLock } from './lock.js';
import { orient, renderAccounting } from './orient.js';
import { runRole, type RunRoleOutcome } from './run-role.js';

/** The candidate of a task that has one (LLR-017); a test that meets an unknown candidate fails here. */
const known = (c: TaskCandidate): Extract<TaskCandidate, { kind: 'known' }> => { if (c.kind !== 'known') throw new Error(c.reason); return c; };

const execFile = promisify(execFileCallback);
const git = (cwd: string, ...args: string[]): Promise<unknown> => execFile('git', ['-C', cwd, ...args]);
const exists = (p: string): Promise<boolean> => stat(p).then(() => true).catch(() => false);

interface Behaviour { text?: string; sessionId?: string; status?: RunStatus }
/** A provider behind the port: records each request, does what the test says a role would do, returns a result. */
class FakeProvider implements ProviderRunnerPort {
  readonly sessionSupport = 'explicit-id' as const;
  readonly calls: RunRequest[] = [];
  behave: (request: RunRequest) => Promise<Behaviour> = async () => ({ text: 'done' });
  async run(request: RunRequest): Promise<RunResult> {
    this.calls.push(request);
    const b = await this.behave(request);
    return {
      runId: request.runId, status: b.status ?? RunStatus.COMPLETED, logPath: '', startedAt: '', completedAt: '', deliveryReceipt: { kind: 'legacy-live-inputs' },
      outputArtifacts: b.text !== undefined ? [{ suggestedPath: 'out.md', type: 'provider-output', content: b.text }] : [],
      ...(b.sessionId !== undefined ? { providerSessionId: b.sessionId } : {}),
      ...(b.status === RunStatus.FAILED ? { error: 'the provider failed (quota)' } : {}),
    };
  }
}
const stdinOf = (r: RunRequest): string => (r.delivery.kind === 'legacy-live-inputs' ? r.delivery.contextText ?? '' : '');
const ran = (o: RunRoleOutcome): Extract<RunRoleOutcome, { kind: 'ran' }> => { if (o.kind !== 'ran') throw new Error(`not launched: ${JSON.stringify(o)}`); return o; };

describe('run-role with a fake provider', () => {
  let repo = '';
  let claude: FakeProvider; let codex: FakeProvider;
  let tick = 0;
  const deps = () => ({ providers: { claude, codex }, clock: { now: () => new Date(Date.UTC(2026, 10, 30, 12, 0, tick++)).toISOString() } });
  const read = (rel: string): Promise<string> => readFile(join(repo, rel), 'utf-8');
  const write = async (rel: string, text: string): Promise<void> => { await mkdir(join(repo, rel, '..'), { recursive: true }); await writeFile(join(repo, rel), text); };

  beforeEach(async () => {
    claude = new FakeProvider(); codex = new FakeProvider();
    repo = await mkdtemp('/private/tmp/T-003-run-');
    await git(repo, 'init', '-q'); await git(repo, 'config', 'user.email', 't@example.com'); await git(repo, 'config', 'user.name', 't');
    await init(repo); // the template: AGENTS.md, process/
    await writeFixtureAssignments(repo); // F-019: the test's own models (builder claude, reviewer and bookkeeper codex), not the owner's
    await write('src/orders.ts', 'export function settleOrder() { return 1; }\n');
    await write('lib/a.ts', 'export const a = 1;\n');
    await write('process/output/tasks/T-A/task.md', '# T-A\n\nFiles: lib/\n\nAcceptance: a is 2.\n');
    await write('process/output/tasks/T-A/status.md', 'State: specified\nLevel: C\nOwner: none\n\nLog:\n- proposed\n');
    await write('process/output/tasks/T-B/task.md', '# T-B\n\nFiles: src/\nMust not change: lib/\n\nAcceptance: settleOrder returns 2.\n');
    await write('process/output/tasks/T-B/status.md', 'State: specified\nLevel: C\nOwner: none\nBuilder conversation: none\nReviewer conversation: none\n\nLog:\n- proposed\n');
    await git(repo, 'add', '-A'); await git(repo, 'commit', '-q', '-m', 'base');
  });
  afterEach(async () => {
    await git(repo, 'worktree', 'prune').catch(() => undefined);
    await rm(repo, { recursive: true, force: true });
  });

  it('LLR-001, LLR-002: one provider call with the whole pack; the run record carries the accounting at launch and after', async () => {
    const args = { root: repo, role: 'builder' as const, task: 'T-B', purpose: 'implement' as const };
    const expected = renderAccounting(args, await orient(args));
    let recordDuringRun = '';
    claude.behave = async (request) => { recordDuringRun = await read(`process/output/tasks/T-B/runs/${request.runId}.md`); return { text: 'built', sessionId: 'c-1' }; };
    const out = ran(await runRole(args, deps()));
    expect(claude.calls).toHaveLength(1);
    expect(codex.calls).toHaveLength(0);
    const request = claude.calls[0]!;
    expect(request).toMatchObject({ runId: 'T-B-builder-1', taskId: 'T-B', role: 'builder', model: 'claude-opus-5-5', effort: 'high', permission: 'write', workingDir: repo, providerSession: { kind: 'fresh' } });
    // every pack file is in the input, framed by its path and digest
    const rows = expected.trimEnd().split('\n').slice(1, -1).map((r) => r.split(','));
    expect(rows.length).toBeGreaterThan(4);
    for (const r of rows) expect(stdinOf(request)).toContain(`=== ${r[4]} (sha256:${r[6]})\n`);
    expect(stdinOf(request)).toContain('Run T-B-builder-1 · task T-B · role builder · purpose implement.');
    // launch form: written before the provider is called, no Ended, the accounting byte for byte
    expect(recordDuringRun).toMatch(/^Role: builder\nProvider: claude\nModel: claude-opus-5-5\nStarted: 2026-11-30T12:00:00.000Z\n\n/);
    expect(recordDuringRun).not.toMatch(/^Ended:/m);
    expect(accountingOf(recordDuringRun)).toBe(expected);
    // finished form
    const record = await read(out.runRecord);
    expect(out.runRecord).toBe('process/output/tasks/T-B/runs/T-B-builder-1.md');
    expect(record).toMatch(/^Ended: 2026-11-30T12:00:01.000Z\nOutcome: completed\nConversation: fresh c-1\nCandidate: [0-9a-f]{40}\+[0-9a-f]{64}$/m);
    expect(accountingOf(record)).toBe(expected);
    expect(record).toContain('"Default" column of process/input/assignments.md');
    expect(await readLock(repo, 'T-B-builder-1')).toBeUndefined();
    expect(await readLock(repo, 'worktree')).toBeUndefined();
    expect((await read('process/output/tasks/T-B/status.md')).startsWith('State: specified\n')).toBe(true); // run-role never changes State
  });

  // T-008, disposition after R-T-008-1: the "Not resolved" notices orient produces are in the role's context; the record
  // whose key cannot be read is not delivered, and the accounting is unchanged. Both name orders of the two LLRs.
  for (const swapped of [false, true]) {
    it(`T-008: the provider request carries orient's "Not resolved" notices, a possible member is reported and not delivered (${swapped ? 'it sorts first' : 'it sorts last'})`, async () => {
      const [readable, unreadable] = swapped ? ['LLR-002.md', 'LLR-001.md'] : ['LLR-001.md', 'LLR-002.md'];
      await write(`process/output/llr/${readable}`, 'Parent: HLR-000\nTask: T-B\n\n# readable — settleOrder returns 2\n');
      await write(`process/output/llr/${unreadable}`, '# UNREADABLE-LLR-TEXT — prose only\n');
      const args = { root: repo, role: 'builder' as const, task: 'T-B', purpose: 'implement' as const };
      const expected = renderAccounting(args, await orient(args));
      const out = ran(await runRole(args, deps()));
      const input = stdinOf(claude.calls[0]!);
      expect(input).toMatch(new RegExp(`=== process/output/llr/${readable.replace('.', '\\.')} \\(sha256:[0-9a-f]{64}\\)\n`));
      expect(input).not.toContain(`=== process/output/llr/${unreadable}`);
      expect(input).not.toContain('UNREADABLE-LLR-TEXT');
      expect(input).toContain('\nNot resolved (reported, not an error):\n');
      expect(input).toContain(`\n  llrs: process/output/llr/${unreadable} gives no readable Task; it may belong in this pack — not delivered (→ bookkeeper)\n`);
      expect(input).toContain('\n  hints: no tool puts lexmap hints into a pack yet (run-role, T-003, does not: its task record does not ask for it)\n'); // every kind of notice alike
      expect(input).toMatch(/\n=== \(asdlc depgraph --around src\/: facts\) \(sha256:[0-9a-f]{64}\)\n/); // T-023: the slice is a pack item, not a notice
      // the notices come after the task context's own lines, as text, not as a pack file
      expect(input.indexOf('Not resolved (reported, not an error):')).toBeGreaterThan(input.indexOf('=== task context (from run-role)'));
      const record = await read(out.runRecord);
      expect(accountingOf(record)).toBe(expected);
      expect(accountingOf(record)).not.toContain(unreadable);
    });
  }

  it('LLR-001: --dry-run and a role with no assignment launch nothing and write nothing', async () => {
    const before = (await execFile('git', ['-C', repo, 'status', '--porcelain'])).stdout;
    const dry = await runRole({ root: repo, role: 'builder', task: 'T-B', purpose: 'implement', dryRun: true }, deps());
    expect(dry.kind).toBe('dry-run');
    if (dry.kind === 'dry-run') { expect(dry.text).toContain('Provider claude, model claude-opus-5-5, effort high'); expect(dry.text).toContain('Run id: T-B-builder-1'); expect(dry.text).toContain('builder,T-B,implement,entry,AGENTS.md,'); }
    const none = await runRole({ root: repo, role: 'trace-verifier', task: 'T-B' }, deps());
    expect(none).toMatchObject({ kind: 'not-launched' });
    if (none.kind === 'not-launched') expect(none.reason).toContain('does not name a provider and model for trace-verifier');
    expect(await runRole({ root: repo, role: 'builder', task: 'T-B', assignment: 'big' }, { ...deps(), providers: { codex } })).toMatchObject({ kind: 'not-launched' }); // no adapter named claude
    expect(claude.calls).toHaveLength(0);
    expect(codex.calls).toHaveLength(0);
    expect((await execFile('git', ['-C', repo, 'status', '--porcelain'])).stdout).toBe(before);
    expect(await readdir(join(repo, 'process/.local'))).toEqual([]); // init makes the folder; no lock, log or candidate was put in it
  });

  it('LLR-008 (correction of 2026-12-01): a builder whose own work changed the dependency slice is not relaunched, and the notice says the slice was not compared', async () => {
    const args = { root: repo, role: 'builder' as const, task: 'T-B', purpose: 'implement' as const };
    claude.behave = async () => { await write('src/built.ts', "import { settleOrder } from './orders.js';\n"); return { text: 'built', sessionId: 'c-1' }; };
    ran(await runRole(args, deps()));
    const same = await runRole(args, deps());
    expect(same).toMatchObject({ kind: 'not-launched' });
    if (same.kind === 'not-launched') {
      expect(same.reason).toContain('run T-B-builder-1 already completed with the same pack apart from its dependency slice, which changed since and is not compared for a builder');
      expect(same.reason).not.toContain('nothing has changed');
    }
    expect(claude.calls).toHaveLength(1);
  });

  it('LLR-003, LLR-008 c/d: fresh <id>, continued <id>, --fresh; an identical finished run is not repeated without --again', async () => {
    const args = { root: repo, role: 'builder' as const, task: 'T-B', purpose: 'implement' as const };
    let n = 0;
    claude.behave = async () => ({ text: 'built', sessionId: `c-${++n}` });
    expect(ran(await runRole(args, deps())).conversation).toBe('fresh c-1');
    expect(await read('process/output/tasks/T-B/status.md')).toContain('Builder conversation: c-1\n');
    // the same request again: nothing changed (status.md apart), so nothing is launched
    const same = await runRole(args, deps());
    expect(same).toMatchObject({ kind: 'not-launched' });
    if (same.kind === 'not-launched') expect(same.reason).toContain('run T-B-builder-1 already completed with the same pack');
    expect(claude.calls).toHaveLength(1);
    // asked for again: a new run that continues the recorded conversation
    const second = ran(await runRole({ ...args, again: true }, deps()));
    expect(second).toMatchObject({ runId: 'T-B-builder-2', conversation: 'continued c-1', repeated: false });
    expect(claude.calls[1]!.providerSession).toEqual({ kind: 'resume', sessionId: 'c-1' });
    expect(await read(second.runRecord)).toMatch(/^Conversation: continued c-1$/m);
    // --fresh ignores the stored conversation
    const third = ran(await runRole({ ...args, again: true, fresh: true }, deps()));
    expect(claude.calls[2]!.providerSession).toEqual({ kind: 'fresh' });
    expect(third.conversation).toBe('fresh c-3');
    expect(await read('process/output/tasks/T-B/status.md')).toContain('Builder conversation: c-3\n');
    // a changed pack is a new request without --again (here: a ledger appears)
    await write('process/output/ledger/src.md', 'orders settle through settleOrder only.\n');
    expect(ran(await runRole(args, deps())).runId).toBe('T-B-builder-4');
    // a provider that returns no identity
    claude.behave = async () => ({ text: 'built' });
    expect(ran(await runRole({ ...args, again: true, fresh: true }, deps())).conversation).toBe('fresh unknown');
    expect(await read('process/output/tasks/T-B/status.md')).toContain('Builder conversation: none\n'); // the id it bypassed is not kept
    // a failed call is recorded as it ended; the same request is then a new run
    claude.behave = async () => ({ status: RunStatus.FAILED });
    const failed = ran(await runRole({ ...args, again: true }, deps()));
    expect(failed).toMatchObject({ runId: 'T-B-builder-6', status: 'failed', error: 'the provider failed (quota)' });
    expect(await read(failed.runRecord)).toMatch(/^Outcome: failed$/m);
    claude.behave = async () => ({ text: 'built' });
    expect(ran(await runRole(args, deps())).runId).toBe('T-B-builder-7');
  });

  it('LLR-004: the candidate moves with the files in scope and with nothing else', async () => {
    const scope = ['src/'];
    const base = known(await candidateOfTask(repo, 'T-B', scope));
    expect(base.candidate).toBe(`${base.baseline}+${base.content}`);
    await write('process/output/tasks/T-B/status.md', 'State: built\nLevel: C\n');
    await write('process/verification/outputs/T-B/test.txt', 'ok\n');
    await write('lib/a.ts', 'export const a = 2;\n');
    await write('src/process/output/x.md', 'a path that only looks like the records folder\n');
    const unrelated = known(await candidateOfTask(repo, 'T-B', scope));
    expect(unrelated.files).toBe(base.files + 1);
    await rm(join(repo, 'src/process'), { recursive: true });
    expect((known(await candidateOfTask(repo, 'T-B', scope))).candidate).toBe(base.candidate); // status, evidence and out-of-scope edits do not move it
    await write('src/orders.ts', 'export function settleOrder() { return 2; }\n');
    const edited = known(await candidateOfTask(repo, 'T-B', scope));
    expect(edited.content).not.toBe(base.content);
    await write('src/extra.ts', 'export const extra = 1;\n');
    const added = known(await candidateOfTask(repo, 'T-B', scope));
    expect(added.content).not.toBe(edited.content); // an untracked file in scope counts
    await rename(join(repo, 'src/extra.ts'), join(repo, 'src/other.ts'));
    const renamed = known(await candidateOfTask(repo, 'T-B', scope));
    expect(renamed.content).not.toBe(added.content);
    await rm(join(repo, 'src/other.ts'));
    expect((known(await candidateOfTask(repo, 'T-B', scope))).content).toBe(edited.content);
    await rm(join(repo, 'src/orders.ts'));
    expect((known(await candidateOfTask(repo, 'T-B', scope))).content).not.toBe(edited.content); // a deletion counts
    // no Start commit in status.md, so the baseline is HEAD (LLR-017): two commits with clean trees and the same files differ by their baseline
    await write('src/orders.ts', 'export function settleOrder() { return 2; }\n');
    await git(repo, 'add', '-A'); await git(repo, 'commit', '-q', '-m', 'second');
    const committed = known(await candidateOfTask(repo, 'T-B', scope));
    expect(committed.content).toBe(edited.content);
    expect(committed.candidate).not.toBe(edited.candidate);
  });

  it('LLR-004, LLR-006 (task.md 2026-11-30, the snapshot removed): a reviewer reads the working tree at the root; its record names the tree\'s candidate; the reviewer\'s message becomes the record', async () => {
    // B's builder edits in scope, adds an untracked file in scope, writes its report.
    claude.behave = async (request) => {
      await writeFile(join(request.workingDir!, 'src/orders.ts'), 'export function settleOrder() { return 2; }\n');
      await writeFile(join(request.workingDir!, 'src/extra.ts'), 'export const extra = 1;\n');
      await writeFile(join(request.workingDir!, 'process/output/tasks/T-B/build-progress.md'), 'npm test: EXECUTED, pass.\n');
      return { text: 'built', sessionId: 'c-1' };
    };
    const built = ran(await runRole({ root: repo, role: 'builder', task: 'T-B', purpose: 'implement' }, deps()));
    const candidate = built.candidate!;
    expect(candidate).toBe((known(await candidateOfTask(repo, 'T-B', ['src/']))).candidate);
    expect(await read(built.runRecord)).toContain(`Candidate: ${candidate}\n`);
    expect(await read(built.runRecord)).not.toMatch(/patch/);
    await write('process/output/tasks/T-B/status.md', (await read('process/output/tasks/T-B/status.md')).replace('State: specified', 'State: built'));

    codex.behave = async () => ({ text: 'Result: approved\n\nThe change settles once.', sessionId: 'r-1' });
    const reviewed = ran(await runRole({ root: repo, role: 'reviewer', task: 'T-B' }, deps()));
    expect(codex.calls).toHaveLength(1);
    const request = codex.calls[0]!;
    // at the root, read-only, never the builder's conversation
    expect(request).toMatchObject({ runId: 'T-B-reviewer-1', workingDir: repo, permission: 'read-only', mode: 'review', providerSession: { kind: 'fresh' } });
    expect(stdinOf(request)).toContain(`Candidate: ${candidate} (recorded by builder run T-B-builder-1)`);
    expect(stdinOf(request)).toContain('Your working directory is the repository root; the working tree is the candidate. Treat it as read-only.');
    expect(stdinOf(request)).not.toContain('The working tree has moved on');
    // LLR-047: the pack names the change and the commands that print it; it holds no line of the change
    expect(stdinOf(request)).toContain('\ngit -c core.quotePath=false diff --no-color --no-ext-diff ');
    expect(stdinOf(request)).not.toContain('+export function settleOrder() { return 2; }');
    expect(stdinOf(request)).toContain('writes it, unchanged, to process/verification/reviews/R-T-B-1.md');
    expect(reviewed.candidate).toBe(candidate);
    expect(await read(reviewed.runRecord)).toContain(`Candidate: ${candidate}\n`);
    expect(reviewed.placed).toBe('process/verification/reviews/R-T-B-1.md');
    expect(await read('process/verification/reviews/R-T-B-1.md')).toBe('Result: approved\n\nThe change settles once.\n');
    expect(await read('process/output/tasks/T-B/status.md')).toContain('Reviewer conversation: r-1\n');
    // no stored patch, no snapshot worktree
    expect(await exists(join(repo, 'process/.local/candidates'))).toBe(false);
    expect((await execFile('git', ['-C', repo, 'worktree', 'list'])).stdout.trim().split('\n')).toHaveLength(1);

    // the same review request again: done; asked again: a second record, the first untouched; a failed run places none
    expect(await runRole({ root: repo, role: 'reviewer', task: 'T-B' }, deps())).toMatchObject({ kind: 'not-launched' });
    codex.behave = async () => ({ text: 'Result: revise\n\n1. Rename it.\n' });
    expect(ran(await runRole({ root: repo, role: 'reviewer', task: 'T-B', again: true }, deps())).placed).toBe('process/verification/reviews/R-T-B-2.md');
    expect(codex.calls[1]!.providerSession).toEqual({ kind: 'resume', sessionId: 'r-1' });
    expect(await read('process/verification/reviews/R-T-B-1.md')).toBe('Result: approved\n\nThe change settles once.\n');
    codex.behave = async () => ({ status: RunStatus.FAILED });
    const failed = ran(await runRole({ root: repo, role: 'reviewer', task: 'T-B', again: true }, deps()));
    expect(failed.placed).toBeUndefined();
    expect((await readdir(join(repo, 'process/verification/reviews'))).filter((n) => n.startsWith('R-T-B-'))).toEqual(['R-T-B-1.md', 'R-T-B-2.md']);

    // an in-scope edit made since the builder's run: the reviewer is still launched with the builder's candidate
    // (LLR-018), and its context and run record carry the moved-tree line
    await write('src/orders.ts', 'export function settleOrder() { return 3; } // later work\n');
    const moved = (known(await candidateOfTask(repo, 'T-B', ['src/']))).candidate;
    expect(moved).not.toBe(candidate);
    codex.behave = async () => ({ text: 'Result: revise\n\n1. The tree moved.\n' });
    const later = ran(await runRole({ root: repo, role: 'reviewer', task: 'T-B' }, deps()));
    const line = `The working tree has moved on since builder run T-B-builder-1: its candidate is now ${moved}.`;
    const told = stdinOf(codex.calls[codex.calls.length - 1]!);
    expect(told).toContain(line);
    expect(told).toContain(`Candidate: ${candidate} (recorded by builder run T-B-builder-1)`);
    expect(told).toContain('Your working directory is the repository root. Treat it as read-only.');
    expect(later.candidate).toBe(candidate);
    expect(await read(later.runRecord)).toContain(`Candidate: ${candidate}\n`);
    expect(await read(later.runRecord)).toContain(line);
    expect(await exists(join(repo, 'process/.local/candidates'))).toBe(false);
  });

  it('R-T-003-1 correction 9 (task.md 2026-11-30): a conversation id recorded with another provider is not sent; the next run starts fresh and replaces it', async () => {
    const args = { root: repo, role: 'builder' as const, task: 'T-B', purpose: 'implement' as const };
    const status = (): Promise<string> => read('process/output/tasks/T-B/status.md');
    // provider A (claude, the Default column) records a-1
    claude.behave = async () => ({ text: 'built', sessionId: 'a-1' });
    expect(ran(await runRole(args, deps())).conversation).toBe('fresh a-1');
    expect(await status()).toContain('Builder conversation: a-1\n');
    // the assignment now names provider B (codex, the "straightforward" column); B returns no id
    codex.behave = async () => ({ text: 'built' });
    const b1 = ran(await runRole({ ...args, again: true, assignment: 'straightforward' }, deps()));
    expect(codex.calls[0]!.providerSession).toEqual({ kind: 'fresh' });
    expect(b1).toMatchObject({ status: 'completed', conversation: 'fresh unknown' });
    expect(await status()).toContain('Builder conversation: none\n');
    expect(await status()).not.toContain('a-1');
    expect(await read(b1.runRecord)).toContain('The stored conversation a-1 was recorded with provider claude; the assignment names codex now, so this run starts a fresh conversation.');
    // B returns an id: it is stored, and the next run on B continues it
    codex.behave = async () => ({ text: 'built', sessionId: 'b-1' });
    expect(ran(await runRole({ ...args, again: true, assignment: 'straightforward' }, deps())).conversation).toBe('fresh b-1');
    expect(await status()).toContain('Builder conversation: b-1\n');
    expect(ran(await runRole({ ...args, again: true, assignment: 'straightforward' }, deps())).conversation).toBe('continued b-1');
    expect(codex.calls[2]!.providerSession).toEqual({ kind: 'resume', sessionId: 'b-1' });
    // back to A: b-1 came from B, so A gets a fresh request and its id replaces b-1
    claude.behave = async () => ({ text: 'built', sessionId: 'a-2' });
    const a2 = ran(await runRole({ ...args, again: true }, deps()));
    expect(claude.calls[1]!.providerSession).toEqual({ kind: 'fresh' });
    expect(a2.conversation).toBe('fresh a-2');
    expect(await status()).toContain('Builder conversation: a-2\n');
    // an id no run record names (written by hand) keeps its old meaning: it is continued
    await write('process/output/tasks/T-B/status.md', (await status()).replace('Builder conversation: a-2', 'Builder conversation: hand-1'));
    expect(ran(await runRole({ ...args, again: true }, deps())).conversation).toBe('continued hand-1');
  });

  it('LLR-006: the bookkeeper gets the transcript of the run it is given and its message becomes S-<runId>.md', async () => {
    await write(transcriptRelPath('T-B-builder-1'), '# T-B-builder-1 · builder · claude\n\n- edit `src/orders.ts`\n');
    expect(await runRole({ root: repo, role: 'bookkeeper', task: 'T-B' }, deps())).toMatchObject({ kind: 'not-launched' });
    codex.behave = async () => ({ text: 'Task: T-B\n\nThe builder edited src/orders.ts.' });
    const out = ran(await runRole({ root: repo, role: 'bookkeeper', task: 'T-B', run: 'T-B-builder-1' }, deps()));
    expect(codex.calls[0]).toMatchObject({ model: 'gpt-6.1-luna', effort: 'low', permission: 'read-only', workingDir: repo });
    expect(codex.calls[0]!.mode).toBeUndefined();
    expect(stdinOf(codex.calls[0]!)).toContain('- edit `src/orders.ts`');
    expect(out.placed).toBe('process/output/sessions/S-T-B-builder-1.md');
    expect(await read('process/output/sessions/S-T-B-builder-1.md')).toBe('Task: T-B\n\nThe builder edited src/orders.ts.\n');
    expect(await read(out.runRecord)).toContain(`,transcript,${transcriptRelPath('T-B-builder-1')},`);
  });

  it('LLR-007, LLR-008 a: a held working-tree lock or a run in progress launches nothing', async () => {
    const args = { root: repo, role: 'builder' as const, task: 'T-B', purpose: 'implement' as const };
    const tree = await takeLock(repo, 'worktree', { owner: 'another builder' });
    if (tree.kind !== 'taken') throw new Error('not taken');
    const blocked = await runRole(args, deps());
    if (blocked.kind !== 'not-launched') throw new Error('launched under a held working-tree lock');
    expect(blocked.reason).toContain('the working tree is locked by another builder');
    expect(claude.calls).toHaveLength(0);
    expect(await readLock(repo, 'T-B-builder-1')).toBeUndefined(); // the run lock it took is released again
    expect(await exists(join(repo, 'process/output/tasks/T-B/runs'))).toBe(false);
    await releaseLock(repo, 'worktree', tree.token);

    // a second call while the first is inside the provider: the first holds the run lock and the working tree
    let inner: RunRoleOutcome | undefined;
    claude.behave = async () => { inner = await runRole(args, deps()); return { text: 'built' }; };
    ran(await runRole(args, deps()));
    if (inner?.kind !== 'not-launched') throw new Error('a second call launched while the run was in progress');
    expect(inner.reason).toContain('run T-B-builder-1 is locked by run-role T-B-builder-1');
    expect(claude.calls).toHaveLength(1);
    expect((await readdir(join(repo, 'process/output/tasks/T-B/runs')))).toEqual(['T-B-builder-1.md']);
  });

  it('R-T-003-1 correction 1: an escaping Candidate in a run record, task id or run id removes and launches nothing outside its folder', async () => {
    await write('outside/keep.txt', 'neighbour\n');
    // A builder record whose Candidate value is an escaping path. A record's Candidate is compared, never used as a path.
    await write('process/output/tasks/T-B/runs/T-B-builder-1.md', '# Run T-B-builder-1\n\nRole: builder\nEnded: 2026-11-30T00:00:00Z\nOutcome: failed\nCandidate: ../../../outside\n');
    const r = ran(await runRole({ root: repo, role: 'builder', task: 'T-B', purpose: 'implement' }, deps()));
    expect(r.runId).toBe('T-B-builder-2');
    expect(await read('outside/keep.txt')).toBe('neighbour\n');

    // A task id or a run id that is not one plain name launches nothing and writes nothing.
    const before = await execFile('git', ['-C', repo, 'status', '--porcelain', '--ignored']);
    for (const task of ['../tasks/T-B', '..', '.', '', 'T-B/../T-A']) {
      const o = await runRole({ root: repo, role: 'builder', task, purpose: 'implement' }, deps());
      expect(o).toMatchObject({ kind: 'not-launched' });
      if (o.kind === 'not-launched') expect(o.reason).toContain('not a plain name');
    }
    const book = await runRole({ root: repo, role: 'bookkeeper', task: 'T-B', run: '../../tasks/T-B-builder-2' }, deps());
    expect(book).toMatchObject({ kind: 'not-launched' });
    if (book.kind === 'not-launched') expect(book.reason).toContain('not a plain name');
    expect(claude.calls).toHaveLength(1);
    expect(codex.calls).toHaveLength(0);
    expect((await execFile('git', ['-C', repo, 'status', '--porcelain', '--ignored'])).stdout).toBe(before.stdout);
  });
});
