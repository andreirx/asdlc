/**
 * T-007: the task's start commit (LLR-015), the reviewer's diff from it (LLR-016) and the candidate's baseline
 * (LLR-017), on temporary repositories with a fake provider behind the provider port. The last case is the task's
 * exit criterion: after a builder commit, the reviewer's pack holds the task's whole diff, and a review made before
 * the commit still names the current candidate.
 */
import { execFile as execFileCallback } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { ProviderRunnerPort, RunRequest, RunResult } from '../application/ports/provider-runner.js';
import { RunStatus } from '../core/run-record.js';
import { candidateOfTask, type TaskCandidate } from './candidate.js';
import { runGate } from './gate.js';
import { init } from './init.js';
import { writeFixtureAssignments } from './test-fixtures.js';
import { orient, renderOrientation } from './orient.js';
import { renderRunRole, runRole, type RunRoleOutcome } from './run-role.js';

const execFile = promisify(execFileCallback);

/**
 * The change read through a `diff` item's two command lines (LLR-047, DDD-005 D-4): each run with `sh -c` at the root
 * (a non-zero exit fails the test), then each listed untracked file as `--- untracked <path>` and its body.
 */
const readThroughCommands = async (repo: string, item: string): Promise<string> => {
  const line = (prefix: string): string => {
    const found = item.split('\n').find((l) => l.startsWith(prefix));
    if (found === undefined) throw new Error(`the diff item has no line starting "${prefix}":\n${item}`);
    return found;
  };
  const tracked = (await execFile('sh', ['-c', line('git -c core.quotePath=false diff ')], { cwd: repo })).stdout;
  const names = (await execFile('sh', ['-c', line('git -c core.quotePath=false ls-files ')], { cwd: repo })).stdout.split('\n').filter((n) => n !== '');
  const bodies = await Promise.all(names.map(async (n) => `--- untracked ${n}\n${await readFile(join(repo, n), 'utf-8')}`));
  return tracked + bodies.join('\n');
};

/** A provider behind the port: records each request, does what the test says a role would do, returns a result. */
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

const STATUS = 'process/output/tasks/T-B/status.md';
const NOT_A_COMMIT = 'a'.repeat(40); // the form of a commit id, but no commit of the repository

describe('a task\'s start commit (T-007)', () => {
  let repo = '';
  let claude: FakeProvider; let codex: FakeProvider;
  let c0 = '';
  let tick = 0;
  const deps = () => ({ providers: { claude, codex }, clock: { now: () => new Date(Date.UTC(2026, 10, 30, 12, 0, tick++)).toISOString() } });
  const git = async (...args: string[]): Promise<string> => (await execFile('git', ['-C', repo, ...args])).stdout;
  const read = (rel: string): Promise<string> => readFile(join(repo, rel), 'utf-8');
  const write = async (rel: string, text: string): Promise<void> => { await mkdir(join(repo, rel, '..'), { recursive: true }); await writeFile(join(repo, rel), text); };
  const commit = async (message: string): Promise<string> => { await git('add', '-A'); await git('commit', '-q', '-m', message); return (await git('rev-parse', 'HEAD')).trim(); };
  const setStatus = (extra = ''): Promise<void> => write(STATUS, `State: specified\nLevel: C\nOwner: none\nBuilder conversation: none\nReviewer conversation: none\n${extra}\nLog:\n- proposed\n`);
  const startLine = async (): Promise<string | undefined> => /^Start commit: (.*)$/m.exec(await read(STATUS))?.[1];
  /** `text` is what the item's commands print (LLR-047); the item itself holds no line of the change. */
  const reviewerDiff = async (): Promise<{ path?: string; text?: string; missing?: string }> => {
    const pack = await orient({ root: repo, role: 'reviewer', task: 'T-B' });
    const f = pack.files.find((x) => x.selector === 'diff');
    if (f !== undefined) expect(f.text).not.toMatch(/^[-+]export /m);
    return { ...(f ? { path: f.path, text: await readThroughCommands(repo, f.text) } : {}), ...(pack.missing.find((m) => m.selector === 'diff') ? { missing: pack.missing.find((m) => m.selector === 'diff')!.note } : {}) };
  };

  beforeEach(async () => {
    claude = new FakeProvider(); codex = new FakeProvider();
    repo = await mkdtemp('/private/tmp/T-007-start-');
    await execFile('git', ['-C', repo, 'init', '-q']);
    await git('config', 'user.email', 't@example.com'); await git('config', 'user.name', 't');
    await init(repo);
    await writeFixtureAssignments(repo); // F-019: the test's own models (builder claude, reviewer codex), not the owner's
    await write('src/orders.ts', 'export function settleOrder() { return 1; }\n');
    await write('lib/a.ts', 'export const a = 1;\n');
    await write('process/output/tasks/T-B/task.md', '# T-B\n\nHLR: HLR-000\nFiles: src/\nMust not change: lib/\n\nAcceptance: settleOrder returns 2.\n');
    await setStatus();
    c0 = await commit('base');
  });
  afterEach(async () => { await rm(repo, { recursive: true, force: true }); });

  describe('LLR-015: run-role records it once', () => {
    it('the first builder run writes HEAD before the provider is called; a later run, after a commit, leaves it', async () => {
      let seenByProvider: string | undefined;
      claude.behave = async () => {
        seenByProvider = await startLine();
        await write('src/orders.ts', 'export function settleOrder() { return 2; }\n');
        await commit('builder: settle returns 2');
        return 'built';
      };
      ran(await runRole({ root: repo, role: 'builder', task: 'T-B', purpose: 'implement' }, deps()));
      expect(seenByProvider).toBe(c0);
      expect(await startLine()).toBe(c0);
      expect((await read(STATUS)).startsWith('State: specified\n')).toBe(true);
      expect(await read(STATUS)).toContain('\nLog:\n- proposed\n'); // the log is untouched
      const c1 = (await git('rev-parse', 'HEAD')).trim();
      expect(c1).not.toBe(c0);
      claude.behave = async () => 'built again';
      ran(await runRole({ root: repo, role: 'builder', task: 'T-B', purpose: 'revise' }, deps()));
      ran(await runRole({ root: repo, role: 'builder', task: 'T-B', purpose: 'revise', again: true, fresh: true }, deps()));
      expect(await startLine()).toBe(c0);
    });

    it('a line that is there is never changed, readable or not; an unreadable one leaves the builder\'s candidate unrecorded', async () => {
      await setStatus('Start commit: zzz\n');
      const out = ran(await runRole({ root: repo, role: 'builder', task: 'T-B', purpose: 'implement' }, deps()));
      expect(await startLine()).toBe('zzz');
      expect(out.candidate).toBeUndefined();
      const record = await read(out.runRecord);
      expect(record).not.toMatch(/^Candidate:/m);
      expect(record).toContain('No candidate is recorded: start commit zzz is not a commit in this repository (process/output/tasks/T-B/status.md).');
    });

    it('a reviewer run writes none; a builder run that is not launched writes none', async () => {
      ran(await runRole({ root: repo, role: 'reviewer', task: 'T-B' }, deps()));
      expect(await startLine()).toBeUndefined();
      ran(await runRole({ root: repo, role: 'builder', task: 'T-B', purpose: 'implement' }, deps()));
      expect(await startLine()).toBe(c0);
      await setStatus(); // the line removed by hand; the same request again is "already completed"
      const same = await runRole({ root: repo, role: 'builder', task: 'T-B', purpose: 'implement' }, deps());
      expect(same).toMatchObject({ kind: 'not-launched' });
      expect(await startLine()).toBeUndefined();
      expect(await runRole({ root: repo, role: 'builder', task: 'T-B', purpose: 'implement', again: true, dryRun: true }, deps())).toMatchObject({ kind: 'dry-run' });
      expect(await startLine()).toBeUndefined();
    });
  });

  describe('LLR-016: the reviewer\'s diff is taken from the start commit', () => {
    it('holds an uncommitted edit, and the same edit after it is committed', async () => {
      await setStatus(`Start commit: ${c0}\n`);
      await write('src/orders.ts', 'export function settleOrder() { return 2; }\n');
      const before = await reviewerDiff();
      expect(before.text).toContain('+export function settleOrder() { return 2; }');
      expect(before.path).toContain(`since the start commit ${c0}`);
      await commit('builder: settle returns 2');
      expect((await git('status', '--porcelain')).trim()).toBe('');
      const after = await reviewerDiff();
      expect(after.text).toContain('+export function settleOrder() { return 2; }');
      expect(after.text).toContain('src/orders.ts');
    });

    it('with no Start commit the basis is HEAD and says so; a committed edit is then not in the diff', async () => {
      await write('src/orders.ts', 'export function settleOrder() { return 2; }\n');
      await commit('builder: settle returns 2');
      // LLR-046: the fixture task has Files: src/, so the note is the scoped one and lib/ stays out of the diff.
      expect((await reviewerDiff()).missing).toBe("no change in the task's Files since HEAD — no candidate");
      await write('src/b.ts', 'export const b = 3;\n');
      await write('lib/a.ts', 'export const a = 3;\n');
      const d = await reviewerDiff();
      expect(d.path).toContain("change since HEAD in the task's Files");
      expect(d.text).toContain('src/b.ts');
      expect(d.text).not.toContain('lib/a.ts');
      expect(d.text).not.toContain('settleOrder');
    });

    it('a clean tree at the start commit is reported as no candidate; an unreadable start commit delivers no diff', async () => {
      await setStatus(`Start commit: ${c0}\n`);
      await commit('status only'); // status.md files are never in the diff
      expect((await reviewerDiff()).missing).toBe(`no change in the task's Files since the start commit ${c0} — no candidate`); // LLR-046
      for (const bad of ['zzz', NOT_A_COMMIT, '--all']) {
        await setStatus(`Start commit: ${bad}\n`);
        await write('src/orders.ts', 'export function settleOrder() { return 2; }\n');
        const d = await reviewerDiff();
        expect(d.text).toBeUndefined();
        expect(d.missing).toBe(`start commit ${bad} is not a commit in this repository`);
      }
    });
  });

  describe('LLR-017: the candidate\'s baseline is the start commit', () => {
    it('a commit of the work leaves the candidate; an in-scope edit moves it; an out-of-scope commit does not', async () => {
      await setStatus(`Start commit: ${c0}\n`);
      await write('src/orders.ts', 'export function settleOrder() { return 2; }\n');
      const uncommitted = known(await candidateOfTask(repo, 'T-B', ['src/']));
      expect(uncommitted.candidate.startsWith(`${c0}+`)).toBe(true);
      expect(uncommitted.basis).toBe('start commit');
      await commit('builder: settle returns 2');
      expect(known(await candidateOfTask(repo, 'T-B', ['src/'])).candidate).toBe(uncommitted.candidate);
      await write('lib/a.ts', 'export const a = 3;\n');
      await commit('outside Files');
      expect(known(await candidateOfTask(repo, 'T-B', ['src/'])).candidate).toBe(uncommitted.candidate);
      await write('src/orders.ts', 'export function settleOrder() { return 3; }\n');
      expect(known(await candidateOfTask(repo, 'T-B', ['src/'])).candidate).not.toBe(uncommitted.candidate);
    });

    it('with no Start commit the baseline is HEAD; with an unreadable one the candidate is unknown', async () => {
      await write('src/orders.ts', 'export function settleOrder() { return 2; }\n');
      const c1 = await commit('work');
      const head = known(await candidateOfTask(repo, 'T-B', ['src/']));
      expect(head.candidate.startsWith(`${c1}+`)).toBe(true);
      expect(head.basis).toBe('HEAD');
      await setStatus(`Start commit: ${NOT_A_COMMIT}\n`);
      expect(await candidateOfTask(repo, 'T-B', ['src/'])).toEqual({ kind: 'unknown', startCommit: NOT_A_COMMIT, reason: `start commit ${NOT_A_COMMIT} is not a commit in this repository` });
    });

    it('an unreadable start commit: gate lists it unknown, makes no finding of it; run-role launches no reviewer', async () => {
      await setStatus(`Start commit: zzz\n`);
      await write(STATUS, (await read(STATUS)).replace('State: specified', 'State: built'));
      await write('process/verification/reviews/R-T-B-1.md', 'Result: approved\nCandidate: x+y\n\nApproved.\n');
      const g = await runGate({ root: repo, task: 'T-B', enforce: true, now: () => '2026-11-30T12:00:00.000Z' });
      expect(g.result?.candidate).toBeUndefined();
      expect(g.result?.unknown).toContainEqual({ record: STATUS, key: 'Start commit' });
      expect(g.result?.checks.find((c) => c.name === 'review')).toMatchObject({ result: 'unknown', detail: 'the current candidate is unknown: start commit zzz is not a commit in this repository' });
      expect(g.result?.findings.some((f) => /Start commit|start commit/.test(f.text))).toBe(false);
      const r = await runRole({ root: repo, role: 'reviewer', task: 'T-B' }, deps());
      expect(r).toMatchObject({ kind: 'not-launched' });
      if (r.kind === 'not-launched') expect(r.reason).toContain('start commit zzz is not a commit in this repository');
      expect(codex.calls).toHaveLength(0);
    });
  });

  it('exit criterion: after a builder commit, the reviewer\'s pack holds the whole diff and the earlier review still names the current candidate', async () => {
    // Builder round 1: edits, does not commit yet.
    claude.behave = async () => { await write('src/orders.ts', 'export function settleOrder() { return 2; }\n'); await write('src/extra.ts', 'export const extra = 1;\n'); return 'built'; };
    const built = ran(await runRole({ root: repo, role: 'builder', task: 'T-B', purpose: 'implement' }, deps()));
    expect(await startLine()).toBe(c0);
    await write(STATUS, (await read(STATUS)).replace('State: specified', 'State: built'));
    // The reviewer judges the uncommitted tree.
    codex.behave = async () => `Result: approved\nCandidate: ${built.candidate}\n\nApproved.\n`;
    const reviewed = ran(await runRole({ root: repo, role: 'reviewer', task: 'T-B' }, deps()));
    expect(reviewed.candidate).toBe(built.candidate);
    // The builder commits its work.
    claude.behave = async () => { await commit('T-B implement round 1'); return 'committed'; };
    const committed = ran(await runRole({ root: repo, role: 'builder', task: 'T-B', purpose: 'implement', again: true }, deps()));
    expect((await git('status', '--porcelain', '--', 'src/')).trim()).toBe('');
    expect(committed.candidate).toBe(built.candidate);
    // The reviewer's pack names the task's whole diff from its start commit (LLR-047: the commands it gives print it,
    // committed or not), and the candidate it is told is the one reviewed.
    codex.behave = async () => 'Result: approved\n\nStill approved.\n';
    ran(await runRole({ root: repo, role: 'reviewer', task: 'T-B', again: true }, deps()));
    const second = stdinOf(codex.calls[1]!);
    expect(second).toContain(`\nBasis: ${c0} (the task's start commit)\n`);
    expect(second).not.toContain('+export function settleOrder() { return 2; }');
    const printed = await readThroughCommands(repo, second);
    expect(printed).toContain('+export function settleOrder() { return 2; }');
    expect(printed).toContain('+export const extra = 1;');
    expect(second).toContain(`Candidate: ${built.candidate} (recorded by builder run T-B-builder-2)`);
    expect(second).not.toContain('The working tree has moved on');
    // The gate: the review made before the commit is for the current candidate, not stale.
    const g = await runGate({ root: repo, task: 'T-B', enforce: false, now: () => '2026-11-30T12:00:00.000Z' });
    expect(g.result?.candidate).toBe(built.candidate);
    expect(g.result?.stale).toEqual([]);
    // With the line removed, the tree's baseline is HEAD again (the rule before T-007), so the tree's candidate differs;
    // since T-010 the current candidate is the one the builder run recorded, and the gate says the tree moved on.
    await write(STATUS, (await read(STATUS)).replace(/^Start commit: .*\n/m, ''));
    const old = await runGate({ root: repo, task: 'T-B', enforce: false, now: () => '2026-11-30T12:00:00.000Z' });
    const tree = known(await candidateOfTask(repo, 'T-B', ['src/'])).candidate;
    expect(tree).not.toBe(built.candidate);
    expect(old.result?.candidate).toBe(built.candidate);
    expect(old.result?.stale).toEqual([]);
    expect(old.result?.treeLine).toBe(`The working tree has moved on since builder run T-B-builder-2: its candidate is now ${tree}.`);
  });

  describe('a Start commit line with an empty value: read as not recorded, never silently (the owner\'s disposition of R-T-007-1)', () => {
    const WARNING = 'status.md has a Start commit line with an empty value, read as not recorded';
    // Both forms an editor leaves: nothing after the colon (not a key line for readHeader), and only spaces after it.
    for (const [form, line] of [['no space after the colon', 'Start commit:\n'], ['spaces after the colon', 'Start commit:   \n']] as const) {
      it(`${form}: run-role fills it and says so in its output and in the run record`, async () => {
        await setStatus(line);
        const args = { root: repo, role: 'builder' as const, task: 'T-B', purpose: 'implement' as const };
        const out = ran(await runRole(args, deps()));
        const status = await read(STATUS);
        expect(await startLine()).toBe(c0);
        expect(status.match(/^start commit:/gim)).toHaveLength(1); // filled in place, not added beside it
        expect(status).toContain('Reviewer conversation: none\nStart commit: ');
        const said = `${WARNING}: run-role wrote ${c0} (HEAD at launch) into it.`;
        expect(out.notes).toContain(said);
        expect(renderRunRole(args, out)).toContain(said);
        expect(await read(out.runRecord)).toContain(said);
      });

      it(`${form}: orient and gate fall back to HEAD and say so; a reviewer launched on it is told`, async () => {
        await setStatus(line);
        await write('src/orders.ts', 'export function settleOrder() { return 2; }\n');
        const pack = await orient({ root: repo, role: 'reviewer', task: 'T-B' });
        expect(pack.missing).toContainEqual({ selector: 'diff', note: `${WARNING}: the diff is taken against HEAD` });
        expect(renderOrientation({ root: repo, role: 'reviewer', task: 'T-B' }, pack)).toContain(`diff: ${WARNING}: the diff is taken against HEAD`);
        expect(pack.files.find((f) => f.selector === 'diff')?.path).toContain('change since HEAD');
        const g = await runGate({ root: repo, task: 'T-B', enforce: false, now: () => '2026-11-30T12:00:00.000Z' });
        const gateSays = `${WARNING} (${STATUS}): the current candidate's baseline is HEAD`;
        expect(g.result?.warnings).toEqual([gateSays]);
        expect(g.text).toContain(`## Warnings\n\n- ${gateSays}\n`);
        expect(g.result?.candidate?.startsWith(`${c0}+`)).toBe(true); // HEAD is c0 here
        ran(await runRole({ root: repo, role: 'reviewer', task: 'T-B' }, deps()));
        const told = `${WARNING}: the candidate's baseline is HEAD (${c0}). A builder run of this task fills the line.`;
        expect(stdinOf(codex.calls[0]!)).toContain(told);
        expect(await read('process/output/tasks/T-B/runs/T-B-reviewer-1.md')).toContain(told);
        expect(await read(STATUS)).toContain(`Reviewer conversation: none\n${line}`); // a reviewer never fills it: the line is as it was
      });
    }

    it('an absent line gives no warning from any of the three tools (tasks from before T-007)', async () => {
      await write('src/orders.ts', 'export function settleOrder() { return 2; }\n');
      const pack = await orient({ root: repo, role: 'reviewer', task: 'T-B' });
      expect(pack.missing.filter((m) => m.note.includes('empty value'))).toEqual([]);
      const g = await runGate({ root: repo, task: 'T-B', enforce: false, now: () => '2026-11-30T12:00:00.000Z' });
      expect(g.result?.warnings).toEqual([]);
      expect(g.text).not.toContain('## Warnings');
      const reviewed = ran(await runRole({ root: repo, role: 'reviewer', task: 'T-B' }, deps()));
      expect(stdinOf(codex.calls[0]!)).not.toContain('empty value');
      expect(reviewed.notes.join('\n')).not.toContain('empty value');
      const args = { root: repo, role: 'builder' as const, task: 'T-B', purpose: 'implement' as const };
      const built = ran(await runRole(args, deps()));
      expect(await startLine()).toBe(c0);
      expect(renderRunRole(args, built)).not.toContain('empty value');
      expect(await read(built.runRecord)).not.toContain('empty value');
    });
  });
});

