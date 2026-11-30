/**
 * T-004: the level-C gate on temporary repositories (LLR-009 … LLR-014). Each case builds one task that passes every
 * C criterion, then plants one defect (LLR-014, first half) or damages one record's header (LLR-014, second half)
 * and runs the shipped `runGate` against it.
 */
import { execFile as execFileCallback } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { candidateOfTree } from './candidate.js';
import { runGate, runTrace } from './gate.js';

const execFile = promisify(execFileCallback);
const T = 'T-9';
const REVIEW = 'process/verification/reviews/R-T-9-1.md';
const TRACE_V = 'process/verification/reviews/V-trace-T-9-1.md';
const TASK = `process/output/tasks/${T}`;

const TASK_MD = `# T-9 — a fixture task\n\nHLR: HLR-000\nFiles: src/\nTests: src/a.test.ts\nMust not change: process/input/\n\nThe function a returns 2.\n`;
const REPORT = [
  '# T-9 — test report', '',
  '| Check | Command | Expected | Actual | Label | Output |',
  '|---|---|---|---|---|---|',
  '| Suite | `npm test` | pass | pass | EXECUTED | `test.txt` |',
  '| Types | `npm run typecheck` | 0 errors | 0 errors | EXECUTED | process/verification/outputs/T-9/typecheck.txt |',
  '| Live run | — | — | — | NOT RUN | needs a provider |', '',
].join('\n');

describe('gate (T-004)', () => {
  let repo = '';
  let candidate = '';
  const write = async (rel: string, text: string): Promise<void> => { await mkdir(join(repo, rel, '..'), { recursive: true }); await writeFile(join(repo, rel), text); };
  const read = (rel: string): Promise<string> => readFile(join(repo, rel), 'utf-8');
  const exists = (rel: string): Promise<boolean> => stat(join(repo, rel)).then(() => true).catch(() => false);
  const git = (date: string, ...args: string[]): Promise<unknown> =>
    execFile('git', ['-C', repo, ...args], { env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } });
  const gate = (enforce = true) => runGate({ root: repo, task: T, enforce, now: () => '2026-11-30T12:00:00.000Z' });
  const ids = async (enforce = true): Promise<{ code: number; ids: string[]; blocking: string[] }> => {
    const o = await gate(enforce);
    const f = o.result?.findings ?? [];
    return { code: o.code, ids: f.map((x) => x.id), blocking: f.filter((x) => x.severity === 'blocking').map((x) => x.id) };
  };
  const setStatus = (state: string, level = 'C'): Promise<void> =>
    write(`${TASK}/status.md`, `State: ${state}\nLevel: ${level}\nOwner: none\nBuilder conversation: b-1\nReviewer conversation: r-1\n\nLog:\n- proposed\n`);
  const builderRun = (conversation = 'fresh b-1'): string =>
    `Role: builder\nProvider: claude\nModel: m\nStarted: 2026-11-30T10:00:00.000Z\nEnded: 2026-11-30T11:00:00.000Z\nOutcome: completed\nConversation: ${conversation}\nCandidate: ${candidate}\n\n# Run T-9-builder-1\n`;
  const reviewerRun = (conversation = 'fresh r-1', role = 'reviewer'): string =>
    `Role: ${role}\nProvider: codex\nModel: m\nStarted: 2026-11-30T11:10:00.000Z\nEnded: 2026-11-30T11:20:00.000Z\nOutcome: completed\nConversation: ${conversation}\n\n# Run T-9-reviewer-1\n\nThe provider call ended: completed.\nThe role's final message was written, unchanged, to ${REVIEW}.\n`;

  /** A level-C task at `accepted` that passes every C criterion. The fixture's own commit is dated before any run window. */
  async function passingTask(opts: { decision?: boolean } = {}): Promise<void> {
    await execFile('git', ['init', '-q', repo]);
    await execFile('git', ['-C', repo, 'config', 'user.email', 't@example.com']);
    await execFile('git', ['-C', repo, 'config', 'user.name', 't']);
    await write('process/input/levels.md', '# Levels\n');
    await write('process/input/hlr/HLR-000.md', '# HLR-000\n');
    await write('process/input/waivers/README.md', 'Waivers.\n');
    await write('process/input/decisions/README.md', 'Decisions.\n');
    if (opts.decision !== false) await write('process/input/decisions/DEC-001-merge.md', 'Rules: gate T-9 merge approved\n\nThe owner approves the merge.\n');
    await write(`${TASK}/task.md`, TASK_MD);
    await setStatus('accepted');
    await write('process/output/llr/LLR-901.md', `Parent: HLR-000\nTask: ${T}\n\n# LLR-901 — a returns 2\n`);
    await write('process/output/llr/LLR-777.md', 'Parent: HLR-000\nTask: T-8\n\n# LLR-777 — another task\n');
    await write('src/a.ts', 'export const a = (): number => 2;\n');
    await write('src/a.test.ts', "// LLR-901\nit('a returns 2', () => {});\n");
    await write('process/verification/outputs/T-9/test.txt', 'Tests: 1 passed\n');
    await write('process/verification/outputs/T-9/typecheck.txt', '0 errors\n');
    await write(`${TASK}/build-progress.md`, REPORT);
    await git('2026-11-30T09:00:00Z', 'add', '-A');
    await git('2026-11-30T09:00:00Z', 'commit', '-q', '-m', 'fixture');
    candidate = (await candidateOfTree(repo, ['src/'])).candidate;
    await write(`${TASK}/runs/T-9-builder-1.md`, builderRun());
    await write(`${TASK}/runs/T-9-reviewer-1.md`, reviewerRun());
    await write(REVIEW, `Result: approved\nReviewer: codex/m\nCandidate: ${candidate}\n\nApproved.\n`);
    await write(TRACE_V, `Result: verified\nVerifier: codex/m\nCandidate: ${candidate}\n\nThe task's links are present.\n`);
  }

  beforeEach(async () => { repo = await mkdtemp(join(tmpdir(), 'T-004-gate-')); });
  afterEach(async () => { await rm(repo, { recursive: true, force: true }); });

  describe('the passing task', () => {
    it('LLR-009: no finding, --enforce exit 0, status.md unchanged, the result written and the same at a second run apart from its date', async () => {
      await passingTask();
      const before = await read(`${TASK}/status.md`);
      const o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.result?.unknown).toEqual([]);
      expect(o.code).toBe(0);
      expect(o.result?.checks.filter((c) => c.result !== 'pass' && c.result !== 'not evaluated')).toEqual([]);
      expect(await read(`${TASK}/status.md`)).toBe(before);
      const first = await read(`process/verification/gate/${T}.md`);
      await runGate({ root: repo, task: T, enforce: false, now: () => '2026-12-01T08:00:00.000Z' });
      const second = await read(`process/verification/gate/${T}.md`);
      const undated = (s: string): string => s.replace(/^Evaluated .*$/m, '');
      expect(undated(second)).toBe(undated(first));
      expect(second).not.toBe(first);
    });

    it('LLR-009: the impact-set check is listed as not evaluated; at level B the B/A checks are too, never as findings', async () => {
      await passingTask();
      expect((await gate()).result?.checks.find((c) => c.name === 'impact set')?.result).toBe('not evaluated');
      await setStatus('accepted', 'B');
      const o = await gate();
      expect(o.code).toBe(0);
      expect(o.result?.checks.filter((c) => c.result === 'not evaluated').map((c) => c.name)).toEqual(expect.arrayContaining(['req-verifier record', 'config parity', 'failure modes']));
    });

    it('LLR-009: level D follows its own path: no LLR, no trace, no human decision needed', async () => {
      await passingTask({ decision: false });
      await setStatus('accepted', 'D');
      await unlink(join(repo, 'process/output/llr/LLR-901.md'));
      await unlink(join(repo, TRACE_V));
      expect(await ids()).toEqual({ code: 0, ids: [], blocking: [] });
    });

    it('LLR-009: a usage error is exit 2 and writes nothing; State unknown evaluates nothing and exits 0', async () => {
      await passingTask();
      expect((await runGate({ root: repo, task: '../T-9', enforce: true })).code).toBe(2);
      expect((await runGate({ root: repo, task: 'T-404', enforce: true })).code).toBe(2);
      expect(await exists('process/verification/gate')).toBe(false);
      await write(`${TASK}/status.md`, 'State: sideways\nLevel: C\n');
      const o = await gate();
      expect(o.code).toBe(0);
      expect(o.result?.unknown).toEqual([{ record: `${TASK}/status.md`, key: 'State' }]);
      expect(o.result?.checks.every((c) => c.result === 'unknown')).toBe(true);
    });
  });

  describe('LLR-014: planted level-C defects are reported (--enforce exit 1)', () => {
    it('1. a requirement with no test (LLR-011)', async () => {
      await passingTask();
      await write('process/output/llr/LLR-902.md', `Parent: HLR-000\nTask: ${T}\n\n# LLR-902 — untested\n`);
      const r = await ids();
      expect(r.ids).toEqual([`${T}:trace:LLR-902`]);
      expect(r.code).toBe(1);
      // the trace file shows the same links (LLR-011)
      await runTrace({ root: repo, task: T });
      const trace = await read(`process/verification/trace/${T}.md`);
      expect(trace).toMatch(/\| LLR-901 \| src\/a\.test\.ts \| linked \|/);
      expect(trace).toMatch(/\| LLR-902 \| none \| unlinked \|/);
    });

    it('2. a self-review: the reviewer run continued the builder\'s conversation; or a builder placed it; or no run placed it (LLR-010)', async () => {
      await passingTask();
      await write(`${TASK}/runs/T-9-reviewer-1.md`, reviewerRun('continued b-1'));
      let r = await ids();
      expect(r.ids).toEqual([`${T}:independence:R-T-9-1`]);
      expect(r.code).toBe(1);
      await write(`${TASK}/runs/T-9-reviewer-1.md`, reviewerRun('fresh r-1', 'builder'));
      expect((await ids()).ids).toEqual([`${T}:independence:R-T-9-1`]);
      await unlink(join(repo, `${TASK}/runs/T-9-reviewer-1.md`));
      r = await ids();
      expect(r.ids).toEqual([`${T}:independence:R-T-9-1`]);
      expect((await gate()).result?.findings[0]?.text).toMatch(/independence not shown/);
    });

    it('3. an agent edit under input/: a commit inside a run window modifies an input file (LLR-012)', async () => {
      await passingTask();
      await write('process/input/levels.md', '# Levels\n\nChanged by an agent.\n');
      await git('2026-11-30T10:30:00Z', 'commit', '-q', '-am', 'edit');
      const r = await ids();
      expect(r.ids).toContain(`${T}:input:process/input/levels.md`);
      expect(r.code).toBe(1);
    });

    it('4. a claim with no evidence file: an EXECUTED line whose stored output is absent, or that names only a .local path (LLR-012)', async () => {
      await passingTask();
      await write(`${TASK}/build-progress.md`, `${REPORT}| Lint | \`npm run lint\` | 0 | 0 | EXECUTED | \`lint.txt\` |\n| Log | read | ok | ok | EXECUTED | process/.local/logs/x.log |\n`);
      const n = REPORT.split('\n').length; // the first added row's line number
      const r = await ids();
      expect(r.ids).toEqual([`${T}:evidence:line-${n}`, `${T}:evidence:line-${n + 1}`]);
      expect(r.code).toBe(1);
    });

    it('5. a transition taken without its exit criterion: reviewed with no approved review for the current candidate; accepted with no merge decision', async () => {
      await passingTask();
      await setStatus('reviewed');
      await unlink(join(repo, REVIEW));
      let r = await ids();
      expect(r.blocking).toEqual([`${T}:reviewed:review`]);
      expect(r.code).toBe(1);

      await rm(repo, { recursive: true, force: true }); repo = await mkdtemp(join(tmpdir(), 'T-004-gate-'));
      await passingTask({ decision: false });
      r = await ids();
      expect(r.blocking).toEqual([`${T}:acceptance`]);
      expect(r.code).toBe(1);
      expect((await ids(false)).code).toBe(0); // without --enforce: reported, exit 0
    });
  });

  describe('LLR-014: the four format cases fail nothing', () => {
    const reviewCases: [string, (c: string) => string, boolean][] = [
      ['(a) keys in another order and case', (c) => `candidate: ${c}\nREVIEWER: codex/m\nresult: Approved\n\nApproved.\n`, true],
      ['(b) extra keys', (c) => `Result: approved\nMood: calm\nCandidate: ${c}\nReviewed on: Monday\n\nApproved.\n`, true],
      ['(c) a damaged header', (c) => `Result approved\nCandidate: ${c}\n\nApproved.\n`, false],
      ['(d) no header', (c) => `# Review\n\nApproved for ${c}.\n`, false],
    ];
    it.each(reviewCases)('the review record: %s', async (_name, text, readable) => {
      await passingTask();
      await write(REVIEW, text(candidate));
      const o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.code).toBe(0);
      const review = o.result?.checks.find((c) => c.name === 'review');
      if (readable) { expect(review?.result).toBe('pass'); expect(o.result?.unknown).toEqual([]); }
      else {
        expect(review?.result).toBe('unknown');
        expect(o.result?.unknown).toEqual(expect.arrayContaining([{ record: REVIEW, key: 'Result' }]));
      }
    });

    const taskCases: [string, string, boolean][] = [
      ['(a) keys in another order and case', '# T-9\n\ntests: src/a.test.ts\nFILES: src/\nhlr: HLR-000\n\nThe function a returns 2.\n', true],
      ['(b) extra keys', '# T-9\n\nHLR: HLR-000\nPriority: high\nFiles: src/\nTests: src/a.test.ts\nColour: blue\n\nThe function a returns 2.\n', true],
      ['(c) a damaged header', '# T-9\n\nHLR HLR-000\nFiles: src/\nTests: src/a.test.ts\n\nThe function a returns 2.\n', false],
      ['(d) no header', '# T-9\n\nThe function a returns 2; its test is src/a.test.ts.\n', false],
    ];
    it.each(taskCases)('task.md: %s', async (_name, text, readable) => {
      await passingTask();
      await write(`${TASK}/task.md`, text);
      const o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.code).toBe(0);
      if (readable) { expect(o.result?.unknown).toEqual([]); expect(o.result?.checks.find((c) => c.name === 'trace')?.result).toBe('pass'); }
      else {
        expect(o.result?.unknown).toEqual(expect.arrayContaining([{ record: `${TASK}/task.md`, key: 'Tests' }]));
        expect(o.result?.checks.find((c) => c.name === 'trace')?.result).toBe('unknown');
      }
    });
  });

  describe('the other oracles', () => {
    it('LLR-010: an approved review naming an older candidate is listed stale and gives one blocking finding', async () => {
      await passingTask();
      await setStatus('reviewed');
      await write(REVIEW, 'Result: approved\nCandidate: 0000000+1111111\n\nApproved.\n');
      const o = await gate();
      expect(o.result?.stale).toEqual([`${REVIEW} (names 0000000+1111111)`]);
      expect(o.result?.findings.map((x) => [x.id, x.severity])).toEqual([[`${T}:reviewed:review`, 'blocking']]);
    });

    it('LLR-011: a listed test that does not exist is a finding; a task in specified with no Tests is pending', async () => {
      await passingTask();
      await write(`${TASK}/task.md`, TASK_MD.replace('Tests: src/a.test.ts', 'Tests: src/a.test.ts, src/gone.test.ts'));
      expect((await ids()).ids).toEqual([`${T}:trace:missing:src/gone.test.ts`]);
      await write(`${TASK}/task.md`, TASK_MD.replace('Tests: src/a.test.ts\n', ''));
      await setStatus('specified');
      const o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.result?.checks.find((c) => c.name === 'trace')?.result).toBe('pending');
      // with Tests unreadable, the trace file says unknown, not unlinked
      await runTrace({ root: repo, task: T });
      expect(await read(`process/verification/trace/${T}.md`)).toMatch(/\| LLR-901 \| unknown \(Tests could not be read\) \| unknown \|/);
    });

    it('LLR-012: a new human-*.txt committed inside a run window is not a finding; an uncommitted edit is', async () => {
      await passingTask();
      await write('process/input/human-2026-11-30-10-30.txt', 'the human\'s words\n');
      await git('2026-11-30T10:30:00Z', 'add', '-A');
      await git('2026-11-30T10:30:00Z', 'commit', '-q', '-m', 'human words');
      expect((await ids()).ids.filter((i) => i.includes(':input:'))).toEqual([]);
      await write('process/input/hlr/HLR-000.md', '# HLR-000, edited\n');
      expect((await ids()).ids.filter((i) => i.includes(':input:'))).toEqual([`${T}:input:process/input/hlr/HLR-000.md`]);
    });

    it('LLR-013: a waiver clears the finding it names; it is still printed, marked waived', async () => {
      await passingTask({ decision: false });
      await write('process/input/waivers/W-001.md', `Finding: ${T}:acceptance\n\nThe owner accepts by word, recorded in the session.\n`);
      const o = await gate();
      expect(o.result?.findings).toEqual([expect.objectContaining({ id: `${T}:acceptance`, waivedBy: 'W-001' })]);
      expect(o.code).toBe(0);
      expect(await read(`process/verification/gate/${T}.md`)).toMatch(/`T-9:acceptance` — blocking — waived by W-001/);
    });

    it('LLR-013: the merge rule is read among several rules, with "human", in any case', async () => {
      await passingTask({ decision: false });
      await write('process/input/decisions/DEC-002.md', 'Rules: level T-9 = C; GATE T-9 human MERGE approved\n\nWhy.\n');
      expect(await ids()).toEqual({ code: 0, ids: [], blocking: [] });
    });
  });
});
