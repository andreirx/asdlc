/**
 * T-004: the level-C gate on temporary repositories (LLR-009 … LLR-014). Each case builds one task that passes every
 * C criterion, then plants one defect (LLR-014, first half) or damages one record's header (LLR-014, second half)
 * and runs the shipped `runGate` against it.
 */
import { execFile as execFileCallback } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readFile, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { candidateOfTask, type TaskCandidate } from './candidate.js';
import { gatherFacts, runGate, runTrace } from './gate.js';
import { approvesHumanReview } from '../core/gate.js';

/** The candidate of a task that has one (LLR-017); a test that meets an unknown candidate fails here. */
const known = (c: TaskCandidate): Extract<TaskCandidate, { kind: 'known' }> => { if (c.kind !== 'known') throw new Error(c.reason); return c; };

const execFile = promisify(execFileCallback);
const T = 'T-9';
const REVIEW = 'process/verification/reviews/R-T-9-1.md';
const TRACE_V = 'process/verification/reviews/V-trace-T-9-1.md';
const TASK = `process/output/tasks/${T}`;
const IMPACT = `process/verification/trace/${T}-impact.md`;
/** An impact file as `asdlc impact` writes it (LLR-043): two keys, then one bold-id list line per item. */
const impactFile = (candidate: string, items: readonly string[], itemsKey = String(items.length)): string =>
  `Candidate: ${candidate}\nItems: ${itemsKey}\n\n# Impact set — ${T}\n\n## Facts\n\n### Items\n\n${items.map((it, i) => `- **I-${i + 1}** — ${it}`).join('\n')}\n`;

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
  // DDD-006 D-5: the builder and the reviewer run on different models, so that the passing task is independent at B and A.
  const builderRun = (conversation = 'fresh b-1', model = 'm'): string =>
    `Role: builder\nProvider: claude\nModel: ${model}\nStarted: 2026-11-30T10:00:00.000Z\nEnded: 2026-11-30T11:00:00.000Z\nOutcome: completed\nConversation: ${conversation}\nCandidate: ${candidate}\n\n# Run T-9-builder-1\n`;
  const reviewerRun = (conversation = 'fresh r-1', role = 'reviewer', model = 'n'): string =>
    `Role: ${role}\nProvider: codex\nModel: ${model}\nStarted: 2026-11-30T11:10:00.000Z\nEnded: 2026-11-30T11:20:00.000Z\nOutcome: completed\nConversation: ${conversation}\n\n# Run T-9-reviewer-1\n\nThe provider call ended: completed.\nThe role's final message was written, unchanged, to ${REVIEW}.\n`;

  /** A level-C task at `accepted` that passes every C criterion. The fixture's own commit is dated before any run window. */
  async function passingTask(opts: { decision?: boolean; levels?: string; committed?: Record<string, string>; change?: Record<string, string | null> } = {}): Promise<void> {
    await execFile('git', ['init', '-q', repo]);
    await execFile('git', ['-C', repo, 'config', 'user.email', 't@example.com']);
    await execFile('git', ['-C', repo, 'config', 'user.name', 't']);
    await write('process/input/levels.md', opts.levels ?? '# Levels\n');
    await write('process/input/hlr/HLR-000.md', '# HLR-000\n');
    await write('process/input/waivers/README.md', 'Waivers.\n');
    await write('process/input/decisions/README.md', 'Decisions.\n');
    await write(`${TASK}/task.md`, TASK_MD);
    await setStatus('accepted');
    await write('process/output/llr/LLR-901.md', `Parent: HLR-000\nTask: ${T}\n\n# LLR-901 — a returns 2\n`);
    await write('process/output/llr/LLR-777.md', 'Parent: HLR-000\nTask: T-8\n\n# LLR-777 — another task\n');
    await write('src/a.ts', 'export const a = (): number => 2;\n');
    await write('src/a.test.ts', "// LLR-901\nit('a returns 2 (LLR-901)', () => {});\n");
    await write('process/verification/outputs/T-9/test.txt', 'Tests: 1 passed\n');
    await write('process/verification/outputs/T-9/typecheck.txt', '0 errors\n');
    await write(`${TASK}/build-progress.md`, REPORT);
    for (const [rel, text] of Object.entries(opts.committed ?? {})) await write(rel, text);
    await git('2026-11-30T09:00:00Z', 'add', '-A');
    await git('2026-11-30T09:00:00Z', 'commit', '-q', '-m', 'fixture');
    // DDD-007 D-6: the task's change names its LLR, so the passing task links HLR → LLR → code → test at B and A.
    await write('src/a.ts', '// LLR-901\nexport const a = (): number => 2;\n');
    // T-027: a test's own change to the task, made before the candidate is computed so that the records stay current.
    for (const [rel, text] of Object.entries(opts.change ?? {})) { if (text === null) await unlink(join(repo, rel)); else await write(rel, text); }
    candidate = (known(await candidateOfTask(repo, 'T-9', ['src/']))).candidate;
    // the human's decision, written after the fixture's commit: an untracked file under input/ (an addition, never a finding)
    if (opts.decision !== false) await write('process/input/decisions/DEC-001-merge.md', 'Rules: gate T-9 merge approved\n\nThe owner approves the merge of T-9.\n');
    await write(`${TASK}/runs/T-9-builder-1.md`, builderRun());
    await write(`${TASK}/runs/T-9-reviewer-1.md`, reviewerRun());
    await write(REVIEW, `Result: approved\nReviewer: codex/n\nCandidate: ${candidate}\n\nApproved. I-1: the module src, checked against LLR-901.\n`);
    // LLR-045: the passing fixture's review names every item of the impact set for its candidate.
    await write(IMPACT, impactFile(candidate, ['touched module src: changed: src/a.ts']));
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

    it('LLR-009, LLR-045: the impact-set check passes for the passing task (it was "not evaluated" before T-025); at level B the B/A checks are not evaluated, never findings', async () => {
      await passingTask();
      expect((await gate()).result?.checks.find((c) => c.name === 'impact set')?.result).toBe('pass');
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

  describe('LLR-025: a backticked …/name.txt names name.txt under outputs/<T>/', () => {
    // Line 78 of T-009's report, copied unchanged.
    const T009_LINE_78 = '| Typecheck and build | `npm run typecheck`, `npm run build` | exit 0 | exit 0, exit 0 | EXECUTED | `…/implement-typecheck-build.txt` |';
    const OUT = `process/verification/outputs/${T}/implement-typecheck-build.txt`;
    const n = REPORT.split('\n').length; // the added row's line number
    const withLine = (line: string): Promise<void> => write(`${TASK}/build-progress.md`, `${REPORT}${line}\n`);
    const evidenceOf = async (): Promise<{ check: string | undefined; findings: { id: string; text: string }[] }> => {
      const o = await gate();
      return { check: o.result?.checks.find((c) => c.name === 'evidence')?.result, findings: (o.result?.findings ?? []).filter((f) => f.id.startsWith(`${T}:evidence:`)) };
    };

    it.each([['…/', T009_LINE_78], ['.../', T009_LINE_78.replace('`…/', '`.../')]])('%s with the file stored: the evidence check passes, no finding', async (_form, line) => {
      await passingTask();
      await write(OUT, 'exit 0\nexit 0\n');
      await withLine(line);
      expect(await evidenceOf()).toEqual({ check: 'pass', findings: [] });
    });

    it('…/ with the file not stored: one line finding that names the path', async () => {
      await passingTask();
      await withLine(T009_LINE_78);
      const e = await evidenceOf();
      expect(e.check).toBe('finding');
      expect(e.findings.map((f) => f.id)).toEqual([`${T}:evidence:line-${n}`]);
      expect(e.findings[0]!.text).toContain(`(named: ${OUT})`);
    });

    it('forms that do not change: a command span with …/ names nothing; …/sub/name.txt and …/name.sh name nothing', async () => {
      for (const span of ['`zsh …/implement-e2e-stop.sh <checkout>`', '`…/sub/implement-typecheck-build.txt`', '`…/implement-e2e-stop.sh`']) {
        await passingTask();
        await write(OUT, 'exit 0\n');
        await write(`process/verification/outputs/${T}/sub/implement-typecheck-build.txt`, 'exit 0\n');
        await write(`process/verification/outputs/${T}/implement-e2e-stop.sh`, 'echo\n');
        await withLine(`| End to end | x | ok | ok | EXECUTED | ${span} |`);
        const e = await evidenceOf();
        expect(e.findings.map((f) => f.id)).toEqual([`${T}:evidence:line-${n}`]);
        expect(e.findings[0]!.text).not.toContain('named:');
        await rm(repo, { recursive: true, force: true }); repo = await mkdtemp(join(tmpdir(), 'T-004-gate-'));
      }
    });
  });

  describe('LLR-028, LLR-029: a claim is read in its whole list item or paragraph; `outputs/<T>/name.txt` is read', () => {
    // T-014's report, lines 35-50 (item 1), copied unchanged.
    const T014_ITEM_1 = [
      "1. Install, end to end. EXECUTED. `bash <script> <repo>` (script in a temporary `T-014-script-*` folder, deleted),",
      "   which clones the repository at the implementing commit into a temporary `T-014-install-*` root, runs `npm ci`,",
      "   `npm run build`, the README's alias line, `asdlc` with no arguments, `asdlc init <target>` and",
      "   `asdlc doctor <target>` on a fresh `git init` target, then `init` again after changing the target's `AGENTS.md`.",
      "   Expected: each step exit 0; `init` reports the installed tree; `doctor` reports, gaps for the unfilled inputs,",
      "   exit 0; the second `init` keeps the owner's files. Actual: clone, `npm ci`, `npm run build` exit 0; `init`",
      "   installed 38 files, exit 0; `doctor` 10 ok, 4 gaps (hlr, conception.md, assignments.md, procedure.md still the",
      "   skeleton), \"4 gaps — reported, nothing stops.\", exit 0; second `init`: refreshed 26, kept 11 (AGENTS.md,",
      "   docs/VISION.md, process/input/…), the added line still in AGENTS.md. PASS. One substitution, stated in the output:",
      "   the clone source is the local repository, not github.com (the commit is not pushed).",
      "   Also in the same output, the mode parts' commands in the target: `orient` exit 0, `lock status` exit 0",
      "   (\"free\"), `run-role --dry-run` exit 0 (\"Not launched … no task record\"), `gate` and `trace` exit 2 with",
      "   \"no task record\" — expected, the fresh target has no task. Temporary root deleted (last line of the output).",
      "   Evidence: `process/verification/outputs/T-014/install-end-to-end.txt`.",
      "   A first run of the same steps under zsh did not capture the exit codes of piped steps (`PIPESTATUS` is bash);",
      "   it was replaced by this bash run, not kept as evidence.",
    ];
    // T-014's report, lines 51-54 (item 2), copied unchanged.
    const T014_ITEM_2 = [
      "2. Commands. EXECUTED (grep of README.md against the usage text). Every `asdlc <command>` in the README (init,",
      "   doctor, orient, run-role, gate, trace, stop, lock take, lock status) and every flag (--force, --fresh, --owner,",
      "   --purpose, --role, --run, --task) is in the usage text. One match, \"asdlc gives a repository\", is the opening",
      "   sentence, not a command. PASS. Evidence: `outputs/T-014/usage.txt`, `outputs/T-014/commands-in-usage.txt`.",
    ];
    // T-014's report, line 60, copied unchanged.
    const T014_LINE_60 = [
      "4. Limits. EXECUTED (task states) + INSPECTION. `outputs/T-014/limits-task-states.txt` lists every task with its",
    ];
    // T-005's report, lines 58-60, copied unchanged.
    const T005_PARAGRAPH = [
      "Correction, 2026-12-01 (same run): the line above is wrong about the baseline. The baseline file's widest line is 239",
      "characters (a table row); its prose lines reach 118. The new section's lines reach 121 (lines 33 and 34). EXECUTED,",
      "`process/verification/outputs/T-005/implement-line-width.txt`.",
    ];
    const OUT_014 = (name: string): string => `process/verification/outputs/T-014/${name}`;
    /** The fixture report, then a blank line, then `lines`; returns the report's line number of `lines[at]`. */
    const withBlock = async (lines: string[], at = 0): Promise<number> => {
      await write(`${TASK}/build-progress.md`, `${REPORT}\n${lines.join('\n')}\n`);
      return REPORT.split('\n').length + 1 + at;
    };
    const evidenceOf = async (): Promise<{ check: string | undefined; lineFindings: { id: string; text: string }[] }> => {
      const o = await gate();
      return { check: o.result?.checks.find((c) => c.name === 'evidence')?.result, lineFindings: (o.result?.findings ?? []).filter((f) => f.id.startsWith(`${T}:evidence:line-`)) };
    };

    it('LLR-028: T-014 item 1, the output on the item\'s 14th line, stored: the evidence check passes', async () => {
      await passingTask();
      await write(OUT_014('install-end-to-end.txt'), 'exit 0\n');
      await withBlock(T014_ITEM_1);
      expect(await evidenceOf()).toEqual({ check: 'pass', lineFindings: [] });
    });

    it('LLR-028: T-005 lines 58-60, the output on the paragraph\'s next line, stored: the evidence check passes', async () => {
      await passingTask();
      await write('process/verification/outputs/T-005/implement-line-width.txt', '121\n');
      await withBlock(T005_PARAGRAPH);
      expect(await evidenceOf()).toEqual({ check: 'pass', lineFindings: [] });
    });

    it('LLR-028: T-014 item 1 with its output not stored: one finding, on the line of the word, naming the path', async () => {
      await passingTask();
      const n = await withBlock(T014_ITEM_1);
      const e = await evidenceOf();
      expect(e.check).toBe('finding');
      expect(e.lineFindings.map((f) => f.id)).toEqual([`${T}:evidence:line-${n}`]);
      expect(e.lineFindings[0]!.text).toContain(`(named: ${OUT_014('install-end-to-end.txt')})`);
      expect(e.lineFindings[0]!.text).toContain('1. Install, end to end. EXECUTED.');
    });

    it.each([
      ['two list items at the same indentation', ['1. Alpha. EXECUTED, no output named here.', '   Still alpha.', '2. Beta. INSPECTION, `test.txt`.']],
      ['two paragraphs', ['Alpha. EXECUTED, no output named here.', 'Still alpha.', '', 'Beta. INSPECTION, `test.txt`.']],
      ['two table rows', ['| Alpha | x | ok | ok | EXECUTED | none |', '| Beta | x | ok | ok | INSPECTION | `test.txt` |']],
      ['an item, then a heading', ['- Alpha. EXECUTED, no output named here.', '## Beta `test.txt`']],
      ['a paragraph, then a table row', ['Alpha. EXECUTED, no output named here.', '| Beta | `test.txt` |']],
      ['a sub-item, then its parent\'s next item', ['1. Parent.', '   - Alpha. EXECUTED, no output named here.', '2. Beta. INSPECTION, `test.txt`.']],
    ])('LLR-028 counterexample, %s: the next block\'s stored output does not evidence the first', async (_name, lines) => {
      await passingTask();
      const at = lines.findIndex((l) => l.includes('EXECUTED'));
      const n = await withBlock(lines, at);
      const e = await evidenceOf();
      expect(e.lineFindings.map((f) => f.id)).toEqual([`${T}:evidence:line-${n}`]);
      expect(e.lineFindings[0]!.text).not.toContain('named:');
    });

    it.each([
      ['in a sub-item (greater indentation)', ['1. Gamma. EXECUTED.', '   - detail: `test.txt`', '   more of the item.']],
      ['on the item\'s first line, before the word', ['1. Gamma, `test.txt`:', '   the run was EXECUTED.']],
      ['on a paragraph\'s first line, before the word', ['Gamma, `test.txt`:', 'the run was EXECUTED.']],
      ['in an indented paragraph', ['  Gamma. EXECUTED.', '  Output: `test.txt`.']],
    ])('LLR-028: the stored output %s evidences the claim', async (_name, lines) => {
      await passingTask();
      await withBlock(lines);
      expect(await evidenceOf()).toEqual({ check: 'pass', lineFindings: [] });
    });

    it('LLR-029: T-014 line 60, `outputs/T-014/limits-task-states.txt` stored: the evidence check passes', async () => {
      await passingTask();
      await write(OUT_014('limits-task-states.txt'), 'T-001 accepted\n');
      await withBlock(T014_LINE_60);
      expect(await evidenceOf()).toEqual({ check: 'pass', lineFindings: [] });
    });

    it('LLR-028 and LLR-029: T-014 item 2, `outputs/T-014/usage.txt` stored, named three lines below the word: passes', async () => {
      await passingTask();
      await write(OUT_014('usage.txt'), 'usage\n');
      await withBlock(T014_ITEM_2);
      expect(await evidenceOf()).toEqual({ check: 'pass', lineFindings: [] });
    });

    it('LLR-029: T-014 line 60 with the file not stored: one finding that names the path', async () => {
      await passingTask();
      const n = await withBlock(T014_LINE_60);
      const e = await evidenceOf();
      expect(e.check).toBe('finding');
      expect(e.lineFindings.map((f) => f.id)).toEqual([`${T}:evidence:line-${n}`]);
      expect(e.lineFindings[0]!.text).toContain(`(named: ${OUT_014('limits-task-states.txt')})`);
    });

    it('LLR-029: the folder is read as written: `outputs/T-9/test.txt` names this task\'s stored output', async () => {
      await passingTask();
      await withBlock([`Delta. EXECUTED, \`outputs/${T}/test.txt\`.`]);
      expect(await evidenceOf()).toEqual({ check: 'pass', lineFindings: [] });
    });

    it.each([
      ['a folder below the task\'s', '`outputs/T-014/sub/limits-task-states.txt`'],
      ['another extension', '`outputs/T-014/limits-task-states.sh`'],
      ['no backticks', 'outputs/T-014/limits-task-states.txt'],
    ])('LLR-029: a form that is not read (%s) names nothing, though the file is stored', async (_name, span) => {
      await passingTask();
      await write(OUT_014('limits-task-states.txt'), 'x\n');
      await write(OUT_014('sub/limits-task-states.txt'), 'x\n');
      await write(OUT_014('limits-task-states.sh'), 'x\n');
      const n = await withBlock([`Epsilon. EXECUTED, ${span}.`]);
      const e = await evidenceOf();
      expect(e.lineFindings.map((f) => f.id)).toEqual([`${T}:evidence:line-${n}`]);
      expect(e.lineFindings[0]!.text).not.toContain('named:');
    });
  });

  describe('LLR-014: the four format cases fail nothing', () => {
    const reviewCases: [string, (c: string) => string, boolean][] = [
      ['(a) keys in another order and case', (c) => `candidate: ${c}\nREVIEWER: codex/m\nresult: Approved\n\nApproved. I-1 checked.\n`, true],
      ['(b) extra keys', (c) => `Result: approved\nMood: calm\nCandidate: ${c}\nReviewed on: Monday\n\nApproved. I-1 checked.\n`, true],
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

  describe('R-T-004-1 correction 1: the newest judging record for the current candidate decides (LLR-010)', () => {
    const placing = (n: number, path: string, conversation: string): string =>
      reviewerRun(conversation).replace('# Run T-9-reviewer-1', `# Run T-9-reviewer-${n}`).replace(REVIEW, path);

    it('review: approved then revise → the revise decides; revise (2) then approved (10) → the approval decides', async () => {
      await passingTask();
      const r2 = 'process/verification/reviews/R-T-9-2.md';
      await write(r2, `Result: revise\nCandidate: ${candidate}\n\nTwo corrections.\n`);
      await write(`${TASK}/runs/T-9-reviewer-2.md`, placing(2, r2, 'fresh r-2'));
      let r = await ids();
      expect(r.blocking).toEqual([`${T}:reviewed:review`]);
      expect(r.code).toBe(1);
      // the reverse order; 10 is newer than 2 although it sorts first as text
      const r10 = 'process/verification/reviews/R-T-9-10.md';
      await write(r10, `Result: approved\nCandidate: ${candidate}\n\nCorrections made. I-1 checked.\n`);
      await write(`${TASK}/runs/T-9-reviewer-10.md`, placing(10, r10, 'fresh r-10'));
      r = await ids();
      expect(r).toEqual({ code: 0, ids: [], blocking: [] });
      expect((await gate()).result?.checks.find((c) => c.name === 'review')?.detail).toMatch(/R-T-9-10\.md/);
    });

    it('trace verification: verified then findings → the findings decide; and the reverse', async () => {
      await passingTask();
      await write('process/verification/reviews/V-trace-T-9-2.md', `Result: findings\nCandidate: ${candidate}\n\nLLR-901 is not asserted.\n`);
      let r = await ids();
      expect(r.blocking).toEqual([`${T}:verified:trace-verification`]);
      await write('process/verification/reviews/V-trace-T-9-3.md', `Result: verified\nCandidate: ${candidate}\n\nFixed.\n`);
      r = await ids();
      expect(r).toEqual({ code: 0, ids: [], blocking: [] });
    });

    it('a newest record with a verdict word the gate does not know reads unknown, not a pass and not a finding', async () => {
      await passingTask();
      await write('process/verification/reviews/R-T-9-2.md', `Result: maybe\nCandidate: ${candidate}\n\nUnsure.\n`);
      const o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.result?.checks.find((c) => c.name === 'review')?.result).toBe('unknown');
      expect(o.result?.unknown).toEqual([{ record: 'process/verification/reviews/R-T-9-2.md', key: 'Result' }]);
    });
  });

  describe('R-T-004-1 correction 2: an unreadable prerequisite is unknown, never a finding and never a pass (LLR-009)', () => {
    it('the report is the only record of the candidate and writes the key in lower case → read', async () => {
      await passingTask();
      await write(`${TASK}/runs/T-9-builder-1.md`, builderRun().replace(/^Candidate: .*\n/m, ''));
      await write(`${TASK}/build-progress.md`, `candidate: ${candidate}\n\n${REPORT}`);
      const o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.result?.checks.find((c) => c.name === 'candidate recorded')).toMatchObject({ result: 'pass', detail: candidate });
    });

    it('a merge decision in prose with no readable Rules → acceptance unknown and Rules listed; one that does not name the task stays absent', async () => {
      await passingTask({ decision: false });
      await write('process/input/decisions/DEC-002-other.md', 'The owner chose Markdown over JSON.\n');
      expect((await ids()).blocking).toEqual([`${T}:acceptance`]); // a decision that does not name the task is not this one
      await write('process/input/decisions/DEC-003-merge.md', 'Approved: the owner merges T-9.\n\nThe owner approves the merge of T-9.\n');
      const o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.code).toBe(0);
      expect(o.result?.checks.find((c) => c.name === 'acceptance')?.result).toBe('unknown');
      expect(o.result?.unknown).toEqual([{ record: 'process/input/decisions/DEC-003-merge.md', key: 'Rules' }]);
    });

    it('task.md gives no readable Files and no review exists → the candidate-bound checks are unknown, Files is listed', async () => {
      await passingTask();
      await write(`${TASK}/task.md`, TASK_MD.replace('Files: src/', 'Files src/'));
      await unlink(join(repo, REVIEW));
      // No finished builder run (LLR-018): the current candidate is the tree's, which needs Files.
      await write(`${TASK}/runs/T-9-builder-1.md`, builderRun().replace(/^Ended: .*\n/m, ''));
      const o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.code).toBe(0);
      for (const name of ['review', 'independence', 'trace-verification']) expect(o.result?.checks.find((c) => c.name === name)?.result).toBe('unknown');
      expect(o.result?.unknown).toEqual(expect.arrayContaining([{ record: `${TASK}/task.md`, key: 'Files' }]));
      // T-010: with a finished builder run, its recorded candidate is current whatever Files says; the review is missing.
      await write(`${TASK}/runs/T-9-builder-1.md`, builderRun());
      const r = await gate();
      expect(r.result?.candidate).toBe(candidate);
      expect(r.result?.checks.find((c) => c.name === 'review')?.result).toBe('finding');
      expect(r.result?.treeLine).toBe("The working tree's candidate cannot be computed: task.md gives no readable Files.");
    });

    it('the run that placed the review gives no readable Role → independence unknown, not pass', async () => {
      await passingTask();
      await write(`${TASK}/runs/T-9-reviewer-1.md`, reviewerRun().replace(/^Role: .*\n/m, ''));
      const o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.result?.checks.find((c) => c.name === 'independence')?.result).toBe('unknown');
      // but a readable builder conversation is still a self-review, whatever the Role
      await write(`${TASK}/runs/T-9-reviewer-1.md`, reviewerRun('continued b-1').replace(/^Role: .*\n/m, ''));
      expect((await ids()).ids).toEqual([`${T}:independence:R-T-9-1`]);
    });

    it('other instances of the class: an unfinished reviewer run, an LLR with no readable Task, a run with no readable Started, a waiver with no readable Finding', async () => {
      await passingTask();
      // an unfinished reviewer run may have placed the review (ledger, correction 10)
      await write(`${TASK}/runs/T-9-reviewer-1.md`, reviewerRun().replace(/^Ended: .*\n/m, '').replace(/^The role's final message.*\n/m, ''));
      let o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.result?.checks.find((c) => c.name === 'independence')?.result).toBe('unknown');
      await write(`${TASK}/runs/T-9-reviewer-1.md`, reviewerRun());

      // the task's only LLR loses its Task line: spec and trace are unknown, not "no LLR"
      await write('process/output/llr/LLR-901.md', 'Parent: HLR-000\n\n# LLR-901 — a returns 2\n');
      o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.result?.checks.find((c) => c.name === 'spec')?.result).toBe('unknown');
      expect(o.result?.checks.find((c) => c.name === 'trace')?.result).toBe('unknown');
      await write('process/output/llr/LLR-901.md', `Parent: HLR-000\nTask: ${T}\n\n# LLR-901 — a returns 2\n`);

      // a run with no readable Started: its window was not searched
      await write(`${TASK}/runs/T-9-builder-1.md`, builderRun().replace(/^Started: .*\n/m, ''));
      o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.result?.checks.find((c) => c.name === 'input')?.result).toBe('unknown');
      await write(`${TASK}/runs/T-9-builder-1.md`, builderRun());

      // a waiver whose Finding cannot be read but whose text names the finding: not counted by --enforce
      await write('process/input/decisions/DEC-001-merge.md', 'Rules: level T-9 = C\n\nNot a merge decision.\n');
      await write('process/input/waivers/W-002.md', `Finding T-9:acceptance\n\nThe owner accepts T-9:acceptance by word.\n`);
      o = await gate();
      expect(o.result?.findings).toEqual([expect.objectContaining({ id: `${T}:acceptance`, waiverUnknown: 'W-002' })]);
      expect(o.code).toBe(0);
      expect(o.result?.unknown).toEqual(expect.arrayContaining([{ record: 'process/input/waivers/W-002.md', key: 'Finding' }]));
    });
  });

  describe('LLR-014: the four format cases on every record the gate reads', () => {
    const KEY = /^([A-Za-z][A-Za-z0-9 _-]{0,40}):[ \t]+(.*)$/;
    const span = (lines: string[]): [number, number] => {
      let i = 0;
      while (i < lines.length && (lines[i]!.trim() === '' || lines[i]!.startsWith('#') || lines[i]!.startsWith('<!--'))) i++;
      let j = i;
      while (j < lines.length && KEY.test(lines[j]!)) j++;
      return [i, j];
    };
    const variants: [string, (t: string) => string, boolean][] = [
      ['(a) keys in another order and case', (t) => { const l = t.split('\n'); const [i, j] = span(l); const h = l.slice(i, j).reverse().map((x, k) => { const m = KEY.exec(x)!; return `${k % 2 ? m[1]!.toUpperCase() : m[1]!.toLowerCase()}: ${m[2]}`; }); return [...l.slice(0, i), ...h, ...l.slice(j)].join('\n'); }, true],
      ['(b) extra keys', (t) => { const l = t.split('\n'); const [i, j] = span(l); return [...l.slice(0, i), 'Mood: calm', ...l.slice(i, j), 'Reviewed on: Monday', ...l.slice(j)].join('\n'); }, true],
      ['(c) a damaged header', (t) => { const l = t.split('\n'); const [i] = span(l); l[i] = l[i]!.replace(':', ''); return l.join('\n'); }, false],
      ['(d) no header', (t) => { const l = t.split('\n'); const [i, j] = span(l); return [...l.slice(0, i), ...l.slice(j)].join('\n'); }, false],
    ];
    const records = (): string[] => [`${TASK}/status.md`, `${TASK}/task.md`, 'process/output/llr/LLR-901.md', `${TASK}/runs/T-9-builder-1.md`, `${TASK}/runs/T-9-reviewer-1.md`, REVIEW, TRACE_V, 'process/input/decisions/DEC-001-merge.md'];
    const cases = ['status', 'task', 'LLR', 'builder run', 'reviewer run', 'review', 'trace verification', 'decision'].flatMap((name, k) => variants.map(([v, f, readable]) => [`${name} — ${v}`, k, f, readable] as const));

    it.each(cases)('%s: no finding, --enforce exit 0', async (_label, k, vary, readable) => {
      await passingTask();
      const base = (await gate()).result!;
      const path = records()[k]!;
      const text = await read(path);
      expect(span(text.split('\n'))[1]).toBeGreaterThan(span(text.split('\n'))[0]); // the record has a header to vary
      await write(path, vary(text));
      const o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.code).toBe(0);
      if (readable) {
        expect(o.result?.unknown).toEqual([]);
        expect(o.result?.checks.map((c) => [c.name, c.result])).toEqual(base.checks.map((c) => [c.name, c.result]));
      } else expect(o.result?.unknown.length).toBeGreaterThan(0);
    });
  });

  describe('R-T-004-2: a set gathered by a key, with a member whose key cannot be read (LLR-011)', () => {
    const LLR_902 = 'process/output/llr/LLR-902.md';
    it('one linked LLR and one with no readable Task → trace unknown (not pass), the Task listed, no finding; spec still passes on the readable one', async () => {
      await passingTask();
      await write(LLR_902, 'Parent: HLR-000\n\n# LLR-902 — b returns 3\n');
      const o = await gate();
      expect(o.result?.findings).toEqual([]);
      expect(o.code).toBe(0);
      expect(o.result?.checks.find((c) => c.name === 'trace')?.result).toBe('unknown');
      expect(o.result?.checks.find((c) => c.name === 'spec')?.result).toBe('pass'); // "an LLR exists" is shown by LLR-901
      expect(o.result?.unknown).toEqual([{ record: LLR_902, key: 'Task' }]);
    });

    it('the same uncertainty beside a readable untested LLR: that finding stays', async () => {
      await passingTask();
      await write(LLR_902, 'Parent: HLR-000\n\n# LLR-902 — b returns 3\n');
      await write('process/output/llr/LLR-903.md', `Parent: HLR-000\nTask: ${T}\n\n# LLR-903 — c returns 4\n`);
      const r = await ids();
      expect(r.ids).toEqual([`${T}:trace:LLR-903`]);
      expect(r.code).toBe(1);
      expect((await gate()).result?.unknown).toEqual([{ record: LLR_902, key: 'Task' }]);
    });

    it('the trace output keeps the known links and carries the unreadable association', async () => {
      await passingTask();
      await write(LLR_902, 'Parent: HLR-000\n\n# LLR-902 — b returns 3\n');
      await runTrace({ root: repo, task: T });
      const trace = await read(`process/verification/trace/${T}.md`);
      expect(trace).toMatch(/\| LLR-901 \| src\/a\.test\.ts \| linked \|/);
      expect(trace).toMatch(/\| LLR-902 \(Task could not be read; may be this task's\) \| none \| unknown \|/);
      expect(trace).toMatch(/The requirement set is incomplete: process\/output\/llr\/LLR-902\.md give no readable Task/);
    });
  });

  describe('T-008: an unreadable decision that names the task is listed also beside a readable approval (LLR-020)', () => {
    const acceptance = (o: Awaited<ReturnType<typeof gate>>) => o.result?.checks.find((c) => c.name === 'acceptance');
    // DEC-001-merge.md (the fixture's readable approval) sorts between DEC-000 and DEC-002: both orders of the facts.
    for (const name of ['DEC-000-prose.md', 'DEC-002-prose.md']) {
      it(`readable approval and ${name} (no readable Rules, names T-9) → pass naming the approval, ${name} listed`, async () => {
        await passingTask();
        await write(`process/input/decisions/${name}`, 'Approved: the owner merges T-9.\n\nThe owner approves the merge of T-9.\n');
        const o = await gate();
        expect(o.result?.findings).toEqual([]);
        expect(o.code).toBe(0);
        expect(acceptance(o)).toMatchObject({ result: 'pass', detail: 'process/input/decisions/DEC-001-merge.md' });
        expect(o.result?.unknown).toEqual([{ record: `process/input/decisions/${name}`, key: 'Rules' }]);
        expect(await read(`process/verification/gate/${T}.md`)).toContain(`## Unknown → bookkeeper\n\n- process/input/decisions/${name}: Rules`);
      });
    }

    it('readable approval and a decision with no readable Rules that does not name the task → pass, nothing listed', async () => {
      await passingTask();
      await write('process/input/decisions/DEC-000-other.md', 'The owner chose Markdown over JSON.\n');
      const o = await gate();
      expect(acceptance(o)?.result).toBe('pass');
      expect(o.result?.unknown).toEqual([]);
    });

    it('the readable approval alone → pass, nothing listed (unchanged)', async () => {
      await passingTask();
      const o = await gate();
      expect(acceptance(o)?.result).toBe('pass');
      expect(o.result?.unknown).toEqual([]);
    });
  });

  describe('LLR-045: the impact-set check (T-025)', () => {
    const THREE = ['touched module src: changed: src/a.ts', 'test src/a.test.ts: imports src/a.ts; requirements: LLR-901', 'lexical hints (lexmap; not facts): the section below'];
    const review = (body: string): Promise<void> => write(REVIEW, `Result: approved\nReviewer: codex/m\nCandidate: ${candidate}\n\n${body}\n`);
    const impactCheck = async () => (await gate()).result?.checks.find((c) => c.name === 'impact set');
    /** The placing reviewer run with an accounting block; `impactSha` undefined: no `impact` row. */
    const placingWithAccounting = (impactSha: string | undefined): string => `${reviewerRun()}\nContext accounting (what the role was given):\n\n\`\`\`csv\nrole,task,purpose,selector,path,bytes,sha256\nreviewer,T-9,,task,${TASK}/task.md,10,${'0'.repeat(64)}\n${impactSha !== undefined ? `reviewer,T-9,,impact,${IMPACT},10,${impactSha}\n` : ''}reviewer,T-9,,total,2 files,20,\n\`\`\`\n`;
    const sha = (text: string): string => createHash('sha256').update(text).digest('hex');

    it('planted defect: a review that skips I-2 → T-9:impact set:I-2, blocking at accepted, open at built; --enforce exit 1', async () => {
      await passingTask();
      await write(IMPACT, impactFile(candidate, THREE));
      await review('I-1 checked. I-3 opened two rows.');
      let o = await gate();
      const f = o.result?.findings.find((x) => x.id === `${T}:impact set:I-2`);
      expect(f).toMatchObject({ severity: 'blocking', text: expect.stringContaining(`${REVIEW} does not name impact-set item I-2 (test src/a.test.ts`) });
      expect(o.result?.findings.map((x) => x.id)).toEqual([`${T}:impact set:I-2`]);
      expect(o.code).toBe(1);
      await setStatus('built');
      o = await gate();
      expect(o.result?.findings.find((x) => x.id === `${T}:impact set:I-2`)?.severity).toBe('open');
    });

    it('counterexamples: every id, a range, a waiver pass or clear it; I-10 and I-23 do not name I-1 … I-3; Items: 0 passes', async () => {
      await passingTask();
      await write(IMPACT, impactFile(candidate, THREE));
      await review('I-1, I-2, I-3: checked.');
      expect(await impactCheck()).toMatchObject({ result: 'pass' });
      await review('I-1 to I-3: checked by the whole suite.');
      expect(await impactCheck()).toMatchObject({ result: 'pass' });
      await review('I-1–I-3 checked.');
      expect(await impactCheck()).toMatchObject({ result: 'pass' });
      await review('I-10 and I-23 checked.');
      expect((await ids()).ids).toEqual([`${T}:impact set:I-1`, `${T}:impact set:I-2`, `${T}:impact set:I-3`]);
      await review('I-1 and I-3 checked.');
      await write('process/input/waivers/W-001.md', `Finding: ${T}:impact set:I-2\n\nThe owner waives it.\n`);
      const o = await gate();
      expect(o.result?.findings.find((x) => x.id === `${T}:impact set:I-2`)?.waivedBy).toBe('W-001');
      expect(o.code).toBe(0);
      await write(IMPACT, impactFile(candidate, []));
      await review('Nothing to name.');
      expect(await impactCheck()).toMatchObject({ result: 'pass', detail: 'the impact set has no item' });
    });

    it('absence and staleness: no impact file or one naming another candidate → T-9:impact set; no approved review and level D → not evaluated', async () => {
      await passingTask();
      await rm(join(repo, IMPACT));
      expect((await ids()).blocking).toEqual([`${T}:impact set`]);
      await write(IMPACT, impactFile('0123+4567', THREE));
      const o = await gate();
      expect(o.result?.findings.map((x) => x.id)).toEqual([`${T}:impact set`]);
      expect(o.result?.stale).toContain(`${IMPACT} (names 0123+4567)`);
      await write(REVIEW, `Result: revise\nCandidate: ${candidate}\n\nOne correction.\n`);
      expect(await impactCheck()).toMatchObject({ result: 'not evaluated', detail: 'no approved review for the current candidate' });
      await passingTask();
      await setStatus('accepted', 'D');
      expect(await impactCheck()).toMatchObject({ result: 'not evaluated' });
    });

    it('format cases: a damaged header, an Items count that does not match, Items: unknown → unknown, no finding; a damaged review → not evaluated', async () => {
      await passingTask();
      await write(IMPACT, impactFile(candidate, THREE).replace(/^Candidate: /, 'Candidate '));
      let o = await gate();
      expect(o.result?.checks.find((c) => c.name === 'impact set')?.result).toBe('unknown');
      expect(o.result?.unknown).toEqual(expect.arrayContaining([{ record: IMPACT, key: 'Candidate' }]));
      expect(o.result?.findings).toEqual([]);
      await write(IMPACT, impactFile(candidate, THREE.slice(0, 2), '3'));
      o = await gate();
      expect(o.result?.checks.find((c) => c.name === 'impact set')?.result).toBe('unknown');
      expect(o.result?.unknown).toEqual(expect.arrayContaining([{ record: IMPACT, key: 'Items' }]));
      await write(IMPACT, `Candidate: ${candidate}\nItems: unknown\n\n# Impact set — T-9\n\n## Facts\n\nThe impact set is unknown: git could not list the changes: boom. No item is given.\n`);
      o = await gate();
      expect(o.result?.checks.find((c) => c.name === 'impact set')).toMatchObject({ result: 'unknown', detail: 'the impact set is unknown: git could not list the changes: boom. No item is given.' });
      expect(o.result?.unknown.filter((u) => u.record === IMPACT)).toEqual([]);
      await write(IMPACT, impactFile(candidate, THREE));
      await write(REVIEW, `Result approved\nCandidate: ${candidate}\n\nI-1.\n`);
      expect(await impactCheck()).toMatchObject({ result: 'not evaluated' });
      expect((await gate()).result?.checks.some((c) => /does not exist yet/.test(c.detail))).toBe(false);
    });

    it('R-T-025-1 change 1: repeated or out-of-order item numbers give unknown, never pass; a range is tested against the ids, with no cut-off', async () => {
      await passingTask();
      await write(IMPACT, impactFile(candidate, THREE.slice(0, 2)).replace('**I-2**', '**I-1**'));
      await review('I-1 checked.');
      let o = await gate();
      expect(o.result?.checks.find((c) => c.name === 'impact set')).toMatchObject({ result: 'unknown', detail: expect.stringContaining('do not run I-1 … I-2 one to one') });
      expect(o.result?.unknown).toEqual(expect.arrayContaining([{ record: IMPACT, key: 'Items' }]));
      expect(o.result?.findings).toEqual([]);
      await write(IMPACT, impactFile(candidate, THREE));
      await review('I-1 to I-10002: checked by the whole suite.');
      expect(await impactCheck()).toMatchObject({ result: 'pass' });
      await review('I-3 to I-1 is not a range; I-1 and I-3 named.');
      o = await gate();
      expect(o.result?.findings.map((x) => x.id)).toEqual([`${T}:impact set:I-2`]);
    });

    it('R-T-025-1 change 2: an impact file that cannot be read gives unknown, no finding; a confirmed absence gives T-9:impact set', async () => {
      if (process.getuid?.() === 0) return;
      await passingTask();
      await chmod(join(repo, IMPACT), 0o000);
      try {
        const o = await gate();
        expect(o.result?.checks.find((c) => c.name === 'impact set')).toMatchObject({ result: 'unknown', detail: expect.stringMatching(/could not be read \(EACCES/) });
        expect(o.result?.findings).toEqual([]);
      } finally { await chmod(join(repo, IMPACT), 0o644); }
      await rm(join(repo, IMPACT));
      expect((await ids()).blocking).toEqual([`${T}:impact set`]);
    });

    it('REQ-4: the run that placed the review read the same impact file → decided on it; another one, or none → unknown, never pass, no per-item finding', async () => {
      await passingTask();
      const text = impactFile(candidate, THREE);
      await write(IMPACT, text);
      await review('I-1, I-2, I-3 checked.');
      await write(`${TASK}/runs/T-9-reviewer-1.md`, placingWithAccounting(sha(text)));
      expect(await impactCheck()).toMatchObject({ result: 'pass' });
      // I-3 replaced by another item, same number, same Candidate: the review never received it
      const changed = impactFile(candidate, [...THREE.slice(0, 2), 'finding F-100: a new finding — names T-9']);
      await write(IMPACT, changed);
      let o = await gate();
      expect(o.result?.checks.find((c) => c.name === 'impact set')).toMatchObject({ result: 'unknown', detail: expect.stringContaining(`read another impact file (sha256 ${sha(text)}; now ${sha(changed)})`) });
      expect(o.result?.findings).toEqual([]);
      // no impact row in the placing run's accounting, and a review that skips I-2: unknown, no finding
      await write(`${TASK}/runs/T-9-reviewer-1.md`, placingWithAccounting(undefined));
      await review('I-1 and I-3 checked.');
      o = await gate();
      expect(o.result?.checks.find((c) => c.name === 'impact set')).toMatchObject({ result: 'unknown', detail: "the deciding review's run T-9-reviewer-1 was given no impact set" });
      expect(o.result?.findings.map((x) => x.id)).not.toContain(`${T}:impact set:I-2`);
      // no run placed the review: decided on the current file, and independence reports it
      await rm(join(repo, `${TASK}/runs/T-9-reviewer-1.md`));
      const r = await ids();
      expect(r.ids).toEqual(expect.arrayContaining([`${T}:impact set:I-2`, `${T}:independence:R-T-9-1`]));
    });
  });
  describe('LLR-040: the level check (T-024)', () => {
    const levelCheck = async () => (await gate()).result?.checks.find((c) => c.name === 'level');
    const twoModules = async (): Promise<void> => {
      await write(`${TASK}/task.md`, TASK_MD.replace('Files: src/', 'Files: src/a.ts src/b/c.ts'));
      await write('src/b/c.ts', 'export const c = 3;\n');
    };

    it('planted defect: level C for a change across two modules → T-9:level, blocking once specified, open at proposed; --enforce exits 1', async () => {
      await passingTask();
      await twoModules();
      const o = await gate();
      const f = o.result?.findings.find((x) => x.id === `${T}:level`);
      expect(f?.severity).toBe('blocking');
      expect(f?.text).toMatch(/^level C is lower than the proposal B of asdlc level \(levels\.md rule 3/);
      expect(o.code).toBe(1);
      await setStatus('proposed');
      expect((await gate()).result?.findings.find((x) => x.id === `${T}:level`)?.severity).toBe('open');
    });

    it('counterexamples: a lowering decision, level B, the passing fixture (D proposed), level D at built, a waiver', async () => {
      await passingTask();
      expect(await levelCheck()).toMatchObject({ result: 'pass', detail: expect.stringContaining('proposal D, recorded C') });
      await twoModules();
      await write('process/input/decisions/DEC-001-merge.md', `Rules: gate ${T} merge approved, level ${T} = C\n\nThe owner approves and keeps C.\n`);
      expect(await levelCheck()).toMatchObject({ result: 'pass', detail: expect.stringContaining('lowered by process/input/decisions/DEC-001-merge.md') });
      await write('process/input/decisions/DEC-001-merge.md', `Rules: gate ${T} merge approved\n\nThe owner approves.\n`);
      await setStatus('accepted', 'B');
      expect((await levelCheck())?.result).toBe('pass');
      await setStatus('built', 'D');
      expect((await ids()).blocking).toContain(`${T}:level`);
      await setStatus('accepted');
      await write('process/input/waivers/W-001.md', `Finding: ${T}:level\n\nThe owner waives it.\n`);
      const o = await gate();
      expect(o.result?.findings.find((x) => x.id === `${T}:level`)?.waivedBy).toBe('W-001');
      expect(o.code).toBe(0);
    });

    it('format cases: a damaged decision that names T-9, Files without a colon, no .git → unknown, never a finding', async () => {
      await passingTask();
      await twoModules();
      await write('process/input/decisions/DEC-002.md', `Rules level ${T} = C\n\nThe owner keeps ${T} at C.\n`);
      let o = await gate();
      expect(o.result?.checks.find((c) => c.name === 'level')?.result).toBe('unknown');
      expect(o.result?.unknown).toContainEqual({ record: 'process/input/decisions/DEC-002.md', key: 'Rules' });
      expect(o.result?.findings.map((x) => x.id)).not.toContain(`${T}:level`);
      await rm(join(repo, 'process/input/decisions/DEC-002.md'));
      await write(`${TASK}/task.md`, TASK_MD.replace('Files: src/', 'Files src/'));
      o = await gate();
      expect(o.result?.checks.find((c) => c.name === 'level')).toMatchObject({ result: 'unknown', detail: expect.stringContaining('task.md names no Files') });
      expect(o.result?.unknown).toContainEqual({ record: `${TASK}/task.md`, key: 'Files' });
      await twoModules();
      await rm(join(repo, '.git'), { recursive: true, force: true });
      o = await gate();
      expect(o.result?.checks.find((c) => c.name === 'level')).toMatchObject({ result: 'unknown', detail: expect.stringContaining('the file list is unknown') });
      expect(o.result?.findings.map((x) => x.id)).not.toContain(`${T}:level`);
    });

    it('the placeholder is gone: no check is named "level against dependency reach"', async () => {
      await passingTask();
      await setStatus('accepted', 'B');
      expect((await gate()).result?.checks.map((c) => c.name)).not.toContain('level against dependency reach');
    });

    it('R-T-024-1 change 1: a CRLF levels.md gives the same finding as its LF form (the review\'s false pass)', async () => {
      await passingTask({ levels: '# Levels\r\n\r\nirreversible:\r\n  - src/critical/\r\n' });
      await write('src/critical/x.ts', 'export const x = 1;\n');
      const f = (await gate()).result?.findings.find((x) => x.id === `${T}:level`);
      expect(f?.text).toMatch(/^level C is lower than the proposal A of asdlc level \(levels\.md rule 1/);
    });

    it('R-T-024-1 change 3: a damaged rule for T-9 is unknown, never a finding; every possible decision is listed whatever the verdict', async () => {
      await passingTask();
      await twoModules();
      await write('process/input/decisions/DEC-003.md', `Rules: level ${T} = Z\n\nThe owner keeps T-9 low.\n`);
      let o = await gate();
      expect(o.result?.checks.find((c) => c.name === 'level')?.result).toBe('unknown');
      expect(o.result?.unknown).toContainEqual({ record: 'process/input/decisions/DEC-003.md', key: 'Rules' });
      expect(o.result?.findings.map((x) => x.id)).not.toContain(`${T}:level`);
      await write('process/input/decisions/DEC-004.md', `Rules: level ${T} = C\n\nThe owner lowers T-9 to C.\n`);
      o = await gate();
      expect(o.result?.checks.find((c) => c.name === 'level')?.result).toBe('pass');
      expect(o.result?.unknown).toContainEqual({ record: 'process/input/decisions/DEC-003.md', key: 'Rules' });
      await rm(join(repo, 'process/input/decisions/DEC-003.md'));
      await rm(join(repo, 'process/input/decisions/DEC-004.md'));
      await write(`${TASK}/task.md`, TASK_MD);
      await rm(join(repo, 'src/b'), { recursive: true }); // back to the passing fixture: one module, D proposed
      await write('process/input/decisions/DEC-005.md', `The owner keeps ${T} where it is.\n`);
      o = await gate();
      expect(o.result?.checks.find((c) => c.name === 'level')?.result).toBe('pass');
      expect(o.result?.unknown).toContainEqual({ record: 'process/input/decisions/DEC-005.md', key: 'Rules' });
    });

    it('R-T-024-1 change 2: an unreadable lowering decision makes the check unknown, not a finding', async () => {
      if (process.getuid?.() === 0) return; // root reads a mode-000 file
      await passingTask();
      await twoModules();
      const dec = join(repo, 'process/input/decisions/DEC-019.md');
      await write('process/input/decisions/DEC-019.md', `Rules: level ${T} = C\n\nLowered.\n`);
      expect((await levelCheck())?.result).toBe('pass');
      await chmod(dec, 0o000);
      try {
        const o = await gate();
        expect(o.result?.checks.find((c) => c.name === 'level')).toMatchObject({ result: 'unknown', detail: expect.stringContaining('DEC-019.md could not be read') });
        expect(o.result?.findings.map((x) => x.id)).not.toContain(`${T}:level`);
      } finally { await chmod(dec, 0o644); }
    });

    it('R-T-024-2 change 1: "level T-9: C" and "Rules: unknown" naming T-9 are unknown and listed, never a finding', async () => {
      await passingTask();
      await twoModules();
      for (const text of [`Rules: level ${T}: C\n\nKept at C.\n`, `Rules: unknown\n\nThe owner keeps ${T} at C.\n`]) {
        await write('process/input/decisions/DEC-006.md', text);
        const o = await gate();
        expect(o.result?.checks.find((c) => c.name === 'level')?.result).toBe('unknown');
        expect(o.result?.unknown).toContainEqual({ record: 'process/input/decisions/DEC-006.md', key: 'Rules' });
        expect(o.result?.findings.map((x) => x.id)).not.toContain(`${T}:level`);
      }
    });

    it('R-T-024-2 change 2: when the level check cannot read task.md, the gate lists its Files key', async () => {
      if (process.getuid?.() === 0) return; // root reads a mode-000 file
      await passingTask();
      const task = join(repo, `${TASK}/task.md`);
      await chmod(task, 0o000);
      try {
        const o = await gate();
        expect(o.result?.checks.find((c) => c.name === 'level')).toMatchObject({ result: 'unknown', detail: expect.stringContaining('task.md could not be read') });
        expect(o.result?.unknown.filter((u) => u.record === `${TASK}/task.md` && u.key === 'Files')).toHaveLength(1);
      } finally { await chmod(task, 0o644); }
    });

    it('REQ-6 through the gate: a scope that contains an irreversible item proposes A', async () => {
      await passingTask({ levels: '# Levels\n\nirreversible:\n  - src/critical/\n' });
      await write('src/critical/x.ts', 'export const x = 1;\n');
      const f = (await gate()).result?.findings.find((x) => x.id === `${T}:level`);
      expect(f?.severity).toBe('blocking');
      expect(f?.text).toMatch(/^level C is lower than the proposal A of asdlc level \(levels\.md rule 1 \(A\): src\/ and the irreversible: item src\/critical\//);
      await setStatus('accepted', 'A');
      expect((await levelCheck())?.result).toBe('pass');
      await setStatus('accepted', 'C');
      await write(`${TASK}/task.md`, TASK_MD.replace('Files: src/', 'Files: src2/'));
      await write('src2/a.ts', 'export const a = 1;\n');
      expect(await levelCheck()).toMatchObject({ result: 'pass', detail: expect.stringContaining('proposal D, recorded C') });
    });
  });

  describe('T-026: independence at B and A (LLR-048, LLR-049, LLR-050; DDD-006)', () => {
    const BUILDER1 = `${TASK}/runs/T-9-builder-1.md`;
    const REVIEWER1 = `${TASK}/runs/T-9-reviewer-1.md`;
    const indep = async () => (await gate()).result?.checks.find((c) => c.name === 'independence');
    /** A reviewer run numbered n that placed `path`, on `model`. */
    const placing = (n: number, path: string, model: string, conversation = `fresh r-${n}`): string =>
      reviewerRun(conversation, 'reviewer', model).replace('# Run T-9-reviewer-1', `# Run T-9-reviewer-${n}`).replace(REVIEW, path);
    const assignments = (reviewerCell: string): string =>
      `# Assignments\n\n| Role | Default |\n|---|---|\n| builder | claude / m |\n| reviewer | ${reviewerCell} |\n`;
    const ASSIGNMENTS = 'process/input/assignments.md';

    describe('LLR-048: the reviewer ran on a model no builder run of the task used', () => {
      it('planted defect at B: the same model through another provider → finding, blocking after reviewed, open before; --enforce 1', async () => {
        await passingTask();
        await setStatus('reviewed', 'B');
        await write(REVIEWER1, reviewerRun('fresh r-1', 'reviewer', 'm'));
        const r = await ids();
        expect(r.ids).toEqual([`${T}:independence:R-T-9-1`]);
        expect(r.blocking).toEqual([`${T}:independence:R-T-9-1`]);
        expect(r.code).toBe(1);
        const text = (await gate()).result?.findings[0]?.text ?? '';
        expect(text).toMatch(/^same model: T-9-reviewer-1 ran codex\/m, the model of builder run T-9-builder-1 of T-9; level B needs a reviewer on another model/);
        await setStatus('built', 'B');
        const o = await gate();
        expect(o.result?.findings.find((x) => x.id === `${T}:independence:R-T-9-1`)?.severity).toBe('open');
      });

      it('a self-review on the same model is reported once, as a self-review', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        await write(REVIEWER1, reviewerRun('continued b-1', 'reviewer', 'm'));
        const o = await gate();
        expect(o.result?.findings.map((x) => x.id)).toEqual([`${T}:independence:R-T-9-1`]);
        expect(o.result?.findings[0]?.text).toMatch(/^self-review: /);
        expect(o.result?.findings[0]?.text).not.toMatch(/same model/);
      });

      it('counterexamples: another model → pass naming it; case does not make two models', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        await write(BUILDER1, builderRun('fresh b-1', 'm-one'));
        await write(REVIEWER1, reviewerRun('fresh r-1', 'reviewer', 'm-two'));
        expect(await indep()).toMatchObject({ result: 'pass', detail: 'R-T-9-1: separate session r-1; model m-two, used by no builder run of T-9' });
        expect((await ids()).code).toBe(0);
        await write(REVIEWER1, reviewerRun('fresh r-1', 'reviewer', 'M-One'));
        expect((await ids()).ids).toEqual([`${T}:independence:R-T-9-1`]);
      });

      it('every builder run counts, whatever its order; the newest with that model is named', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        await write(BUILDER1, builderRun('fresh b-1', 'm-one'));
        await write(`${TASK}/runs/T-9-builder-2.md`, builderRun('continued b-1', 'm-two'));
        await write(REVIEWER1, reviewerRun('fresh r-1', 'reviewer', 'm-one'));
        let o = await gate();
        expect(o.result?.findings.map((x) => x.id)).toEqual([`${T}:independence:R-T-9-1`]);
        expect(o.result?.findings[0]?.text).toMatch(/builder run T-9-builder-1 of T-9/);
        await write(`${TASK}/runs/T-9-builder-10.md`, builderRun('continued b-1', 'm-one'));
        o = await gate();
        expect(o.result?.findings[0]?.text).toMatch(/builder run T-9-builder-10 of T-9/);
      });

      it('level A gives the same finding; level C does not compare models (P-1)', async () => {
        await passingTask();
        await write(REVIEWER1, reviewerRun('fresh r-1', 'reviewer', 'm'));
        await setStatus('accepted', 'A');
        expect((await ids()).ids).toContain(`${T}:independence:R-T-9-1`);
        await setStatus('accepted', 'C');
        expect(await indep()).toMatchObject({ result: 'pass', detail: 'R-T-9-1: separate session r-1' });
        expect((await ids()).ids).toEqual([]);
      });

      it('format cases at B: a missing or unknown Model is unknown and listed, never a finding; a readable same model decides over an unreadable conversation', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        await write(REVIEWER1, reviewerRun().replace(/^Model: .*\n/m, ''));
        let o = await gate();
        expect(o.result?.findings).toEqual([]);
        expect(o.code).toBe(0);
        expect(o.result?.checks.find((c) => c.name === 'independence')?.result).toBe('unknown');
        expect(o.result?.unknown).toContainEqual({ record: REVIEWER1, key: 'Model' });
        await write(REVIEWER1, reviewerRun());
        await write(BUILDER1, builderRun('fresh b-1', 'unknown'));
        o = await gate();
        expect(o.result?.findings).toEqual([]);
        expect(o.result?.checks.find((c) => c.name === 'independence')?.result).toBe('unknown');
        expect(o.result?.unknown).toContainEqual({ record: BUILDER1, key: 'Model' });
        await write(BUILDER1, builderRun());
        await write(REVIEWER1, reviewerRun('fresh unknown', 'reviewer', 'm'));
        expect((await ids()).ids).toEqual([`${T}:independence:R-T-9-1`]);
      });

      it('"or a human" at B: no run placed the review → independence not shown; a waiver of it clears it', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        await unlink(join(repo, REVIEWER1));
        const o = await gate();
        expect(o.result?.findings.map((x) => x.id)).toEqual([`${T}:independence:R-T-9-1`]);
        expect(o.result?.findings[0]?.text).toMatch(/independence not shown/);
        await write('process/input/waivers/W-001.md', `Finding: ${T}:independence:R-T-9-1\n\nThe owner reviewed T-9 in person.\n`);
        const w = await gate();
        expect(w.result?.findings[0]?.waivedBy).toBe('W-001');
        expect(w.code).toBe(0);
      });

      it('correction: only the deciding review is judged; an older same-model approval after a newer revise gives nothing, and the swap gives the finding', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        await write(REVIEWER1, reviewerRun('fresh r-1', 'reviewer', 'm'));
        const r2 = 'process/verification/reviews/R-T-9-2.md';
        await write(r2, `Result: revise\nCandidate: ${candidate}\n\nOne correction.\n`);
        await write(`${TASK}/runs/T-9-reviewer-2.md`, placing(2, r2, 'n'));
        let o = await gate();
        expect(o.result?.checks.find((c) => c.name === 'independence')?.result).toBe('not evaluated');
        expect(o.result?.findings.map((x) => x.id)).not.toContain(`${T}:independence:R-T-9-1`);
        await write(REVIEW, `Result: revise\nCandidate: ${candidate}\n\nOne correction.\n`);
        await write(REVIEWER1, reviewerRun('fresh r-1', 'reviewer', 'n'));
        await write(r2, `Result: approved\nCandidate: ${candidate}\n\nApproved. I-1 checked.\n`);
        await write(`${TASK}/runs/T-9-reviewer-2.md`, placing(2, r2, 'm'));
        o = await gate();
        expect(o.result?.findings.map((x) => x.id)).toEqual([`${T}:independence:R-T-9-2`]);
        expect(o.result?.findings[0]?.text).toMatch(/^same model: T-9-reviewer-2 ran codex\/m/);
      });
    });

    describe('LLR-049: at A, a human owner of the review', () => {
      it('approvesHumanReview reads the rule among others, without case, with spaces; human is required; the task is whole', () => {
        expect(approvesHumanReview('gate T-9 human review approved', 'T-9')).toBe(true);
        expect(approvesHumanReview('gate T-9 merge approved; gate T-9 Human  Review Approved', 'T-9')).toBe(true);
        expect(approvesHumanReview('gate T-9 review approved', 'T-9')).toBe(false);
        expect(approvesHumanReview('gate T-90 human review approved', 'T-9')).toBe(false);
        expect(approvesHumanReview(undefined, 'T-9')).toBe(false);
      });

      it('planted defect at A: no decision → finding human owner, blocking after reviewed; pending before', async () => {
        await passingTask();
        await setStatus('reviewed', 'A');
        const r = await ids();
        expect(r.ids).toEqual([`${T}:independence:human owner`]);
        expect(r.blocking).toEqual([`${T}:independence:human owner`]);
        expect(r.code).toBe(1);
        expect((await gate()).result?.findings[0]?.text).toBe(`level A needs a human owner of the review: no decision whose Rules hold "gate ${T} human review approved"`);
        await setStatus('built', 'A');
        const o = await gate();
        expect(o.result?.findings.map((x) => x.id)).not.toContain(`${T}:independence:human owner`);
        expect(o.result?.checks.find((c) => c.name === 'independence')).toMatchObject({ result: 'pending', detail: expect.stringContaining('human owner: a human decision "Rules: gate T-9 human review approved"') });
      });

      it('counterexamples: the rule passes, also among others; no "human" or another task does not', async () => {
        await passingTask();
        await setStatus('accepted', 'A');
        const dec = 'process/input/decisions/DEC-002-review.md';
        await write(dec, `Rules: gate ${T} human review approved\n\nThe owner owns the review.\n`);
        expect(await indep()).toMatchObject({ result: 'pass', detail: `R-T-9-1: separate session r-1; model n, used by no builder run of ${T}; human owner: ${dec}` });
        expect((await ids()).code).toBe(0);
        await write(dec, `Rules: gate ${T} merge approved; gate ${T} Human  Review Approved\n\nBoth.\n`);
        expect((await indep())?.result).toBe('pass');
        await write(dec, `Rules: gate ${T} review approved\n\nNo human.\n`);
        expect((await ids()).ids).toEqual([`${T}:independence:human owner`]);
        await write(dec, `Rules: gate T-90 human review approved\n\nAnother task.\n`);
        expect((await ids()).ids).toEqual([`${T}:independence:human owner`]);
      });

      it('both halves report their own findings', async () => {
        await passingTask();
        await setStatus('reviewed', 'A');
        await write(REVIEWER1, reviewerRun('fresh r-1', 'reviewer', 'm'));
        expect((await ids()).ids.sort()).toEqual([`${T}:independence:R-T-9-1`, `${T}:independence:human owner`].sort());
      });

      it('format case: a damaged decision that names the task → unknown, Rules listed, no finding', async () => {
        await passingTask();
        await setStatus('accepted', 'A');
        const damaged = 'process/input/decisions/DEC-003.md';
        await write(damaged, `Rules gate ${T} human review approved\n\nThe owner owns ${T}'s review.\n`);
        const o = await gate();
        expect(o.result?.findings).toEqual([]);
        expect(o.result?.checks.find((c) => c.name === 'independence')?.result).toBe('unknown');
        expect(o.result?.unknown).toContainEqual({ record: damaged, key: 'Rules' });
      });

      it('correction: an unreadable decision is listed beside a readable approval, in both orders of number', async () => {
        for (const [approving, damaged] of [['DEC-002', 'DEC-003'], ['DEC-005', 'DEC-004']] as const) {
          await rm(repo, { recursive: true, force: true });
          await mkdir(repo, { recursive: true });
          await passingTask();
          await setStatus('accepted', 'A');
          const a = `process/input/decisions/${approving}.md`;
          const b = `process/input/decisions/${damaged}.md`;
          await write(a, `Rules: gate ${T} human review approved\n\nThe owner owns the review.\n`);
          await write(b, `No header. The owner wrote about ${T}.\n`);
          const o = await gate();
          expect(o.result?.findings).toEqual([]);
          expect(o.result?.checks.find((c) => c.name === 'independence')).toMatchObject({ result: 'pass', detail: expect.stringContaining(`human owner: ${a}`) });
          expect(o.result?.unknown).toContainEqual({ record: b, key: 'Rules' });
        }
      });

      it('at B there is no owner half', async () => {
        await passingTask();
        await setStatus('reviewed', 'B');
        const o = await gate();
        expect(o.result?.findings.map((x) => x.id)).not.toContain(`${T}:independence:human owner`);
        expect(o.result?.checks.find((c) => c.name === 'independence')?.detail).not.toMatch(/human owner/);
      });
    });

    describe('R-T-026-1: at B and A, unread evidence is listed whatever the verdict, and only shown evidence passes', () => {
      const once = (list: readonly { record: string; key: string }[] | undefined, record: string, key: string): number =>
        (list ?? []).filter((u) => u.record === record && u.key === key).length;

      it('change 1: a builder run file that cannot be read → unknown, listed, never a pass; a readable same model still decides', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        const b2 = `${TASK}/runs/T-9-builder-2.md`;
        await write(b2, builderRun('continued b-1', 'n'));
        await chmod(join(repo, b2), 0o000);
        try {
          let o = await gate();
          expect(o.result?.findings).toEqual([]);
          expect(o.result?.checks.find((c) => c.name === 'independence')).toMatchObject({ result: 'unknown', detail: expect.stringContaining(`${b2} could not be read`) });
          expect(once(o.result?.unknown, b2, '(file could not be read)')).toBe(1);
          await write(REVIEWER1, reviewerRun('fresh r-1', 'reviewer', 'm'));
          o = await gate();
          expect(o.result?.findings.map((x) => x.id)).toEqual([`${T}:independence:R-T-9-1`]);
          expect(once(o.result?.unknown, b2, '(file could not be read)')).toBe(1);
        } finally { await chmod(join(repo, b2), 0o644); }
      });

      it('change 1: no builder run at all → unknown, not pass; at C unchanged', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        await unlink(join(repo, BUILDER1));
        expect(await indep()).toMatchObject({ result: 'unknown', detail: `R-T-9-1: no builder run of ${T} gives a model to compare` });
        expect((await ids()).ids).not.toContain(`${T}:independence:R-T-9-1`);
        await setStatus('accepted', 'C');
        expect((await indep())?.result).toBe('pass');
      });

      it('change 2: a run whose Role reads unknown is a possible builder → unknown and listed, not pass', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        const other = `${TASK}/runs/T-9-run-3.md`;
        await write(other, builderRun('fresh x-3', 'n').replace(/^Role: builder$/m, 'Role: unknown'));
        const o = await gate();
        expect(o.result?.findings).toEqual([]);
        expect(o.result?.checks.find((c) => c.name === 'independence')?.result).toBe('unknown');
        expect(once(o.result?.unknown, other, 'Role')).toBe(1);
      });

      it('change 2: the placing run\'s Role reads unknown → unknown and listed, not a self-review; a builder conversation is still one', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        await write(REVIEWER1, reviewerRun('fresh r-1', 'unknown'));
        let o = await gate();
        expect(o.result?.findings).toEqual([]);
        expect(o.result?.checks.find((c) => c.name === 'independence')).toMatchObject({ result: 'unknown', detail: `${REVIEWER1}: Role could not be read` });
        expect(once(o.result?.unknown, REVIEWER1, 'Role')).toBe(1);
        await write(REVIEWER1, reviewerRun('continued b-1', 'unknown'));
        o = await gate();
        expect(o.result?.findings.map((x) => x.id)).toEqual([`${T}:independence:R-T-9-1`]);
        expect(o.result?.findings[0]?.text).toMatch(/^self-review: .* ran in conversation b-1/);
        expect(once(o.result?.unknown, REVIEWER1, 'Role')).toBe(1);
      });

      it('change 2: at A, a decision naming the task with Rules: unknown → owner half unknown and listed, no finding; a readable rule that does not approve stays a finding', async () => {
        await passingTask();
        await setStatus('accepted', 'A');
        const dec = 'process/input/decisions/DEC-002-review.md';
        await write(dec, `Rules: unknown\n\nThe owner wrote about ${T}'s review.\n`);
        let o = await gate();
        expect(o.result?.findings.map((x) => x.id)).not.toContain(`${T}:independence:human owner`);
        expect(o.result?.checks.find((c) => c.name === 'independence')).toMatchObject({ result: 'unknown', detail: expect.stringContaining(`human owner: ${dec} name ${T} and give no readable Rules`) });
        expect(once(o.result?.unknown, dec, 'Rules')).toBe(1);
        await write(dec, `Rules: gate ${T} review approved\n\nNo human.\n`);
        o = await gate();
        expect(o.result?.findings.map((x) => x.id)).toEqual([`${T}:independence:human owner`]);
      });

      it('change 3: a same-model finding still lists the placing run\'s unreadable Conversation, once', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        await write(REVIEWER1, reviewerRun('fresh unknown', 'reviewer', 'm'));
        const o = await gate();
        expect(o.result?.findings.map((x) => x.id)).toEqual([`${T}:independence:R-T-9-1`]);
        expect(o.result?.findings[0]?.text).toMatch(/^same model: /);
        expect(once(o.result?.unknown, REVIEWER1, 'Conversation')).toBe(1);
      });

      it('change 3 (and R-T-026-2 change 2): with no placing run, a builder run without Model or Conversation is still listed beside the "not shown" finding', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        await unlink(join(repo, REVIEWER1));
        await write(BUILDER1, builderRun('fresh unknown', 'unknown'));
        const o = await gate();
        expect(o.result?.findings.map((x) => x.id)).toEqual([`${T}:independence:R-T-9-1`]);
        expect(o.result?.findings[0]?.text).toMatch(/independence not shown/);
        expect(once(o.result?.unknown, BUILDER1, 'Model')).toBe(1);
        expect(once(o.result?.unknown, BUILDER1, 'Conversation')).toBe(1);
      });

      it('R-T-026-2 change 1: the placing run file cannot be read → unknown and listed once, not "not shown"; all files readable and none placed it → the finding, and a waiver clears it', async () => {
        await passingTask();
        await setStatus('accepted', 'B');
        await chmod(join(repo, REVIEWER1), 0o000);
        try {
          const o = await gate();
          expect(o.result?.findings).toEqual([]);
          expect(o.code).toBe(0);
          expect(o.result?.checks.find((c) => c.name === 'independence')).toMatchObject({ result: 'unknown', detail: `no readable run record placed ${REVIEW}; ${REVIEWER1} could not be read and may have` });
          expect(once(o.result?.unknown, REVIEWER1, '(file could not be read)')).toBe(1);
        } finally { await chmod(join(repo, REVIEWER1), 0o644); }
        await write(REVIEWER1, reviewerRun().replace(/^The role's final message.*\n/m, ''));
        const r = await gate();
        expect(r.result?.findings.map((x) => x.id)).toEqual([`${T}:independence:R-T-9-1`]);
        expect(r.result?.findings[0]?.text).toMatch(/independence not shown/);
        expect(r.code).toBe(1);
        await write('process/input/waivers/W-001.md', `Finding: ${T}:independence:R-T-9-1\n\nThe owner reviewed T-9 in person.\n`);
        expect((await gate()).code).toBe(0);
      });

      it('the same rule before a review (LLR-050): a run file that cannot be read is listed beside the warning', async () => {
        await passingTask();
        await setStatus('built', 'B');
        await unlink(join(repo, REVIEW));
        await unlink(join(repo, REVIEWER1));
        await write(ASSIGNMENTS, assignments('codex / m'));
        const b2 = `${TASK}/runs/T-9-builder-2.md`;
        await write(b2, builderRun('continued b-1', 'n'));
        await chmod(join(repo, b2), 0o000);
        try {
          const o = await gate();
          expect(o.result?.warnings).toHaveLength(1);
          expect(once(o.result?.unknown, b2, '(file could not be read)')).toBe(1);
          expect(o.result?.findings).toEqual([]);
        } finally { await chmod(join(repo, b2), 0o644); }
      });

      it('at C, a placing run whose Role reads unknown is read as before (P-1; reported as F-039)', async () => {
        await passingTask();
        await write(REVIEWER1, reviewerRun('fresh r-1', 'unknown'));
        expect((await ids()).ids).toEqual([`${T}:independence:R-T-9-1`]);
      });
    });

    describe('LLR-050: before an approved review at B and A, assignments.md gives a warning or an unknown entry', () => {
      /** The passing task at `built`, its review not written yet. */
      const noReview = async (level: string): Promise<void> => { await passingTask(); await setStatus('built', level); await unlink(join(repo, REVIEW)); await unlink(join(repo, REVIEWER1)); };

      it('the reviewer assigned the builder\'s model → one warning; not evaluated; no finding; --enforce 0', async () => {
        await noReview('B');
        await write(ASSIGNMENTS, assignments('codex / m'));
        const o = await gate();
        expect(o.result?.warnings).toEqual([`assignments.md assigns the reviewer codex / m (Default column), the model of builder run T-9-builder-1 of ${T}: at level B a review by that assignment gives a same-model finding; run the reviewer with another --assignment column, or have a human review`]);
        expect(o.result?.checks.find((c) => c.name === 'independence')?.result).toBe('not evaluated');
        expect(o.result?.findings).toEqual([]);
        expect(o.code).toBe(0);
      });

      it('counterexamples: another model; level C; an approved review → no warning', async () => {
        await noReview('B');
        await write(ASSIGNMENTS, assignments('codex / n'));
        expect((await gate()).result?.warnings).toEqual([]);
        await write(ASSIGNMENTS, assignments('codex / m'));
        await setStatus('built', 'C');
        expect((await gate()).result?.warnings).toEqual([]);
        await rm(repo, { recursive: true, force: true });
        await mkdir(repo, { recursive: true });
        await passingTask();
        await setStatus('accepted', 'B');
        await write(ASSIGNMENTS, assignments('codex / m'));
        expect((await gate()).result?.warnings).toEqual([]);
      });

      it('format cases: absent, or a reviewer cell "—" → no warning, the entry listed, no finding, --enforce 0', async () => {
        await noReview('B');
        let o = await gate();
        expect(o.result?.warnings).toEqual([]);
        expect(o.result?.unknown).toContainEqual({ record: ASSIGNMENTS, key: 'reviewer (Default column)' });
        expect(o.result?.checks.find((c) => c.name === 'independence')?.result).toBe('not evaluated');
        expect(o.result?.findings).toEqual([]);
        expect(o.code).toBe(0);
        await write(ASSIGNMENTS, assignments('—'));
        o = await gate();
        expect(o.result?.warnings).toEqual([]);
        expect(o.result?.unknown).toContainEqual({ record: ASSIGNMENTS, key: 'reviewer (Default column)' });
      });

      it('a builder run with no Model is listed; another builder run\'s readable model still gives the warning', async () => {
        await noReview('B');
        await write(ASSIGNMENTS, assignments('codex / m'));
        const b2 = `${TASK}/runs/T-9-builder-2.md`;
        await write(b2, builderRun('continued b-1').replace(/^Model: .*\n/m, ''));
        const o = await gate();
        expect(o.result?.warnings).toHaveLength(1);
        expect(o.result?.warnings[0]).toMatch(/builder run T-9-builder-1 of T-9/);
        expect(o.result?.unknown).toContainEqual({ record: b2, key: 'Model' });
        expect(o.result?.findings).toEqual([]);
      });

      it('at C nothing is listed for assignments.md', async () => {
        await noReview('C');
        const o = await gate();
        expect(o.result?.unknown).not.toContainEqual({ record: ASSIGNMENTS, key: 'reviewer (Default column)' });
        expect(o.result?.warnings).toEqual([]);
      });
    });
  });
  describe('T-027: the trace at B and A (LLR-051, LLR-052, LLR-053; DDD-007)', () => {
    const TRACE_FILE = `process/verification/trace/${T}.md`;
    const traceCheck = async (): Promise<{ result: string | undefined; detail: string | undefined; ids: string[]; blocking: string[]; code: number; unknown: readonly { record: string; key: string }[] }> => {
      const o = await gate();
      const c = o.result?.checks.find((x) => x.name === 'trace');
      const f = (o.result?.findings ?? []).filter((x) => x.id.startsWith(`${T}:trace`));
      return { result: c?.result, detail: c?.detail, ids: f.map((x) => x.id), blocking: f.filter((x) => x.severity === 'blocking').map((x) => x.id), code: o.code, unknown: o.result?.unknown ?? [] };
    };
    const owner = (): Promise<void> => write('process/input/decisions/DEC-002-owner.md', 'Rules: gate T-9 human review approved\n\nThe owner reviewed T-9.\n');
    const PLANTED = "// LLR-901\nit('a returns 2 (LLR-901)', () => {});\ndescribe('parser', () => {\n  it('reads a name', () => {});\n});\n";

    it('LLR-051, LLR-053 P-2: the passing task at B links HLR-000 → LLR-901 → src/a.ts → src/a.test.ts; another task\'s readable LLR makes nothing unknown; the B file is written', async () => {
      await passingTask();
      await setStatus('accepted', 'B');
      const t = await traceCheck();
      expect(t).toMatchObject({ result: 'pass', detail: 'LLR-901 → src/a.ts → src/a.test.ts', ids: [], code: 0, unknown: [] });
      expect((await runTrace({ root: repo, task: T })).code).toBe(0);
      const file = await read(TRACE_FILE);
      expect(file).toContain('# Trace — T-9 (level B: HLR → LLR → code → test)');
      expect(file).toContain('The change: since HEAD (no start commit recorded).');
      expect(file).toContain('| LLR-901 | HLR-000 | src/a.ts | src/a.test.ts | linked |');
      expect(file).not.toContain('LLR-777');
      expect(file).toContain('## Derived (reported upward)\n\nNone.\n');
    });

    it('LLR-051, LLR-053: an LLR of the task named by no changed source file → "no code", T-9:trace:nocode:<LLR>, blocking after verified', async () => {
      await passingTask({ committed: { 'process/output/llr/LLR-902.md': `Parent: HLR-000\nTask: ${T}\n\n# LLR-902\n`, 'src/a.test.ts': "// LLR-901 LLR-902\nit('a returns 2 (LLR-901, LLR-902)', () => {});\n" } });
      await setStatus('accepted', 'B');
      expect(await traceCheck()).toMatchObject({ result: 'finding', ids: [`${T}:trace:nocode:LLR-902`], blocking: [`${T}:trace:nocode:LLR-902`] });
      await runTrace({ root: repo, task: T });
      expect(await read(TRACE_FILE)).toContain('| LLR-902 | HLR-000 | none | src/a.test.ts | no code |');
    });

    it('LLR-053 planted defect at A: a test case with no requirement, not flagged → T-9:trace:test:src/a.test.ts, blocking, its line and title; --enforce 1; open at built', async () => {
      await passingTask({ change: { 'src/a.test.ts': PLANTED } });
      await owner();
      await setStatus('accepted', 'A');
      const t = await traceCheck();
      expect(t).toMatchObject({ result: 'finding', ids: [`${T}:trace:test:src/a.test.ts`], blocking: [`${T}:trace:test:src/a.test.ts`], code: 1 });
      expect((await gate()).result?.findings.map((x) => x.id)).toEqual([`${T}:trace:test:src/a.test.ts`]);
      expect((await gate()).result?.findings[0]?.text).toContain("line 4 'reads a name'");
      await setStatus('built', 'A');
      expect((await gate()).result?.findings.filter((x) => x.id.startsWith(`${T}:trace`)).map((x) => x.severity)).toEqual(['open']);
    });

    it('LLR-053 counterexamples: the same case flagged DERIVED at A → no finding, exit 0, one derived item counted; the planted case at B → no finding, listed', async () => {
      await passingTask({ change: { 'src/a.test.ts': PLANTED.replace("'reads a name'", "'DERIVED: reads a name'") } });
      await owner();
      await setStatus('accepted', 'A');
      expect(await traceCheck()).toMatchObject({ result: 'pass', ids: [], code: 0, detail: `LLR-901 → src/a.ts → src/a.test.ts; 1 derived items listed by \`asdlc trace\` in ${TRACE_FILE}` });
      await write('src/a.test.ts', PLANTED);
      await setStatus('accepted', 'B');
      const b = await gate();
      expect(b.result?.findings.filter((x) => x.id.startsWith(`${T}:trace`))).toEqual([]);
      await runTrace({ root: repo, task: T });
      expect(await read(TRACE_FILE)).toContain("- Test with no requirement: src/a.test.ts:4 'reads a name' — not flagged derived");
    });

    it('LLR-053 waiver: a waiver naming T-9:trace:test:src/a.test.ts clears it; --enforce 0', async () => {
      await passingTask({ change: { 'src/a.test.ts': PLANTED } });
      await owner();
      await setStatus('accepted', 'A');
      await write('process/input/waivers/W-001.md', `Finding: ${T}:trace:test:src/a.test.ts\n\nThe owner accepts the parser test.\n`);
      const o = await gate();
      expect(o.result?.findings.find((x) => x.id === `${T}:trace:test:src/a.test.ts`)?.waivedBy).toBe('W-001');
      expect(o.code).toBe(0);
    });

    it('LLR-052: a changed test file not in Tests is read; a deleted one is not', async () => {
      await passingTask({ committed: { 'src/d.test.ts': "it('old', () => {});\n" }, change: { 'src/c.test.ts': "it('new helper', () => {});\n", 'src/d.test.ts': null } });
      await setStatus('accepted', 'B');
      await runTrace({ root: repo, task: T });
      const file = await read(TRACE_FILE);
      expect(file).toContain("- Test with no requirement: src/c.test.ts:1 'new helper' — not flagged derived");
      expect(file).not.toContain('src/d.test.ts');
    });

    it('LLR-053 format cases at B: Start commit zzz → the check unknown, no nocode finding; with a readable untested LLR added, trace:<LLR> is still given and the check reads finding', async () => {
      await passingTask();
      await write(`${TASK}/status.md`, 'State: accepted\nLevel: B\nOwner: none\nStart commit: zzz\n\nLog:\n- proposed\n');
      const t = await traceCheck();
      expect(t).toMatchObject({ result: 'unknown', ids: [] });
      expect(t.detail).toContain('start commit zzz is not a commit in this repository');
      await runTrace({ root: repo, task: T });
      const file = await read(TRACE_FILE);
      expect(file).toContain('start commit zzz is not a commit in this repository');
      expect(file).not.toContain('no code');
      await write('process/output/llr/LLR-902.md', `Parent: HLR-000\nTask: ${T}\n\n# LLR-902\n`);
      expect(await traceCheck()).toMatchObject({ result: 'finding', ids: [`${T}:trace:LLR-902`] });
    });

    it('LLR-051 correction (B-T-027-1 on D-2): an LLR file that cannot be read makes HLR-001 unknown, no trace:hlr; readable again → trace:hlr:HLR-001', async () => {
      await passingTask();
      await write(`${TASK}/task.md`, TASK_MD.replace('HLR: HLR-000', 'HLR: HLR-000 HLR-001'));
      await setStatus('accepted', 'B');
      await chmod(join(repo, 'process/output/llr/LLR-777.md'), 0o000);
      try {
        const t = await traceCheck();
        expect(t.ids).toEqual([]);
        expect(t.result).toBe('unknown');
        expect(t.unknown).toContainEqual({ record: 'process/output/llr/LLR-777.md', key: '(file could not be read)' });
      } finally { await chmod(join(repo, 'process/output/llr/LLR-777.md'), 0o644); }
      expect((await traceCheck()).ids).toEqual([`${T}:trace:hlr:HLR-001`]);
    });

    it('F-040 disposition: at B an id followed by ": " links code and tests (\'// LLR-901: …\', describe(\'LLR-901: …\')); no derived item', async () => {
      await passingTask({
        committed: { 'src/a.test.ts': "describe('LLR-901: a returns 2', () => {\n  it('returns 2', () => {});\n});\n" },
        change: { 'src/a.ts': '// LLR-901: a returns 2\nexport const a = (): number => 2;\n' },
      });
      await setStatus('accepted', 'B');
      expect(await traceCheck()).toMatchObject({ result: 'pass', ids: [], detail: 'LLR-901 → src/a.ts → src/a.test.ts' });
      await runTrace({ root: repo, task: T });
      expect(await read(TRACE_FILE)).toContain('## Derived (reported upward)\n\nNone.\n');
    });

    it('F-040 disposition: at B the LLR → test step is textNamesId\'s — a test file naming LLR-901 only inside R-LLR-901-1 → T-9:trace:LLR-901; at C it stays linked', async () => {
      await passingTask({ committed: { 'src/a.test.ts': "// R-LLR-901-1\nit('a returns 2 (T-9)', () => {});\n" } });
      await setStatus('accepted', 'B');
      expect(await traceCheck()).toMatchObject({ result: 'finding', ids: [`${T}:trace:LLR-901`] });
      await runTrace({ root: repo, task: T });
      expect(await read(TRACE_FILE)).toContain('| LLR-901 | HLR-000 | src/a.ts | none | no test |');
      await setStatus('accepted', 'C');
      expect(await traceCheck()).toMatchObject({ result: 'pass', ids: [] });
    });

    it('R-T-027-1 change 1, gathered: an LLR file with Task: unknown makes HLR-001 unknown, listed; Tests: unknown at B is no file name (at C unchanged)', async () => {
      await passingTask();
      await write(`${TASK}/task.md`, TASK_MD.replace('HLR: HLR-000', 'HLR: HLR-000 HLR-001'));
      await write('process/output/llr/LLR-905.md', 'Task: unknown\nParent: HLR-001\n\n# LLR-905\n');
      await setStatus('accepted', 'B');
      const t = await traceCheck();
      expect(t).toMatchObject({ result: 'unknown', ids: [] });
      expect(t.unknown).toContainEqual({ record: 'process/output/llr/LLR-905.md', key: 'Task' });
      await unlink(join(repo, 'process/output/llr/LLR-905.md'));
      expect((await traceCheck()).ids).toEqual([`${T}:trace:hlr:HLR-001`]);
      await write(`${TASK}/task.md`, TASK_MD.replace('Tests: src/a.test.ts', 'Tests: unknown'));
      const b = await traceCheck();
      expect(b).toMatchObject({ result: 'unknown', ids: [] });
      expect(b.unknown).toContainEqual({ record: `${TASK}/task.md`, key: 'Tests' });
      await setStatus('accepted', 'C');
      expect((await traceCheck()).ids).toEqual([`${T}:trace:missing:unknown`, `${T}:trace:task`, `${T}:trace:LLR-901`]); // LLR-011, unchanged (P-1)
    });

    it('R-T-027-1 change 2, gathered: a listed test that cannot be read gives no trace:missing, trace:task or trace:<LLR> at B; unknown', async () => {
      await passingTask();
      await setStatus('accepted', 'B');
      await chmod(join(repo, 'src/a.test.ts'), 0o000);
      try {
        const t = await traceCheck();
        expect(t).toMatchObject({ result: 'unknown', ids: [] });
        expect(t.detail).toContain('src/a.test.ts is listed in Tests and could not be read');
        await runTrace({ root: repo, task: T });
        expect(await read(TRACE_FILE)).toContain('Listed in Tests and could not be read: src/a.test.ts');
      } finally { await chmod(join(repo, 'src/a.test.ts'), 0o644); }
    });

    it('R-T-027-1 change 2, gathered: an unreadable changed source keeps the links, makes B unknown and is not counted as derived', async () => {
      await passingTask({ change: { 'src/extra.ts': 'export const x = 1;\n' } });
      await setStatus('accepted', 'B');
      expect(await traceCheck()).toMatchObject({ result: 'pass', detail: `LLR-901 → src/a.ts → src/a.test.ts; 1 derived items listed by \`asdlc trace\` in ${TRACE_FILE}` });
      await chmod(join(repo, 'src/extra.ts'), 0o000);
      try {
        const t = await traceCheck();
        expect(t).toMatchObject({ result: 'unknown', ids: [] });
        expect(t.detail).toContain('src/extra.ts, a changed source file, could not be read');
        await runTrace({ root: repo, task: T });
        const file = await read(TRACE_FILE);
        expect(file).toContain('| LLR-901 | HLR-000 | src/a.ts | src/a.test.ts | linked |');
        expect(file).toContain('- Code with no requirement of the task: src/extra.ts:1 — unknown');
      } finally { await chmod(join(repo, 'src/extra.ts'), 0o644); }
    });

    it('R-T-027-1 change 3, gathered: an LLR file named LLR-[x.md is an id at B, not a pattern; the gate and asdlc trace run', async () => {
      await passingTask({ change: { 'src/a.ts': '// LLR-901 LLR-[x\nexport const a = (): number => 2;\n' } });
      await write('process/output/llr/LLR-[x.md', `Parent: HLR-000\nTask: ${T}\n\n# LLR-[x\n`);
      await setStatus('accepted', 'B');
      expect(await traceCheck()).toMatchObject({ result: 'finding', ids: [`${T}:trace:LLR-[x`] });
      expect((await runTrace({ root: repo, task: T })).code).toBe(0);
      expect(await read(TRACE_FILE)).toContain('| LLR-[x | HLR-000 | src/a.ts | none | no test |');
    });

    it('R-T-027-1 change 4, gathered: Tests "./src/a.test.ts" and git\'s src/a.test.ts are one file: one trace:test finding at A, and one waiver clears it', async () => {
      await passingTask({ change: { 'src/a.test.ts': PLANTED } });
      await write(`${TASK}/task.md`, TASK_MD.replace('Tests: src/a.test.ts', 'Tests: ./src/a.test.ts'));
      await owner();
      await setStatus('accepted', 'A');
      expect((await gate()).result?.findings.map((x) => x.id)).toEqual([`${T}:trace:test:src/a.test.ts`]);
      await write('process/input/waivers/W-002.md', `Finding: ${T}:trace:test:src/a.test.ts\n\nThe owner accepts the parser test.\n`);
      expect((await gate()).code).toBe(0);
    });

    it('R-T-027-2 change 1, gathered: Tests "/src/a.test.ts" is never read as its relative namesake, which exists: no link, unknown at B', async () => {
      await passingTask();
      await write(`${TASK}/task.md`, TASK_MD.replace('Tests: src/a.test.ts', 'Tests: /src/a.test.ts'));
      await setStatus('accepted', 'B');
      const t = await traceCheck();
      expect(t).toMatchObject({ result: 'unknown', ids: [] });
      expect(t.detail).toContain('/src/a.test.ts is listed in Tests and could not be read (not a path inside the repository');
      await runTrace({ root: repo, task: T });
      const file = await read(TRACE_FILE);
      expect(file).not.toContain('| LLR-901 | HLR-000 | src/a.ts | /src/a.test.ts | linked |');
      expect(file).toContain('| LLR-901 | HLR-000 | src/a.ts | unknown |');
    });

    it('R-T-027-2 change 1, gathered, at A: Tests "/src/a.test.ts ../src/a.test.ts" beside the changed, planted src/a.test.ts → one finding, on the relative file only', async () => {
      await passingTask({ change: { 'src/a.test.ts': PLANTED } });
      await write(`${TASK}/task.md`, TASK_MD.replace('Tests: src/a.test.ts', 'Tests: /src/a.test.ts ../src/a.test.ts'));
      await owner();
      await setStatus('accepted', 'A');
      expect((await traceCheck()).ids).toEqual([`${T}:trace:test:src/a.test.ts`]);
    });

    it('R-T-027-3, gathered: Tests "./../example.test.ts sub/../../example.test.ts" is never looked up: unknown, no trace finding; "sub/../src/a.test.ts" folds inside and links', async () => {
      await passingTask();
      await write(`${TASK}/task.md`, TASK_MD.replace('Tests: src/a.test.ts', 'Tests: ./../example.test.ts sub/../../example.test.ts'));
      await setStatus('accepted', 'B');
      const facts = (await gatherFacts(repo, T, '2026-11-30T12:00:00.000Z'))!;
      const outside = { kind: 'unreadable', reason: 'not a path inside the repository (absolute, or leaving it); not read' };
      expect([...facts.traceDepth.testFiles]).toEqual([['./../example.test.ts', outside], ['sub/../../example.test.ts', outside]]);
      expect(await traceCheck()).toMatchObject({ result: 'unknown', ids: [] });
      await write(`${TASK}/task.md`, TASK_MD.replace('Tests: src/a.test.ts', 'Tests: sub/../src/a.test.ts'));
      expect(await traceCheck()).toMatchObject({ result: 'pass', ids: [], detail: 'LLR-901 → src/a.ts → src/a.test.ts' });
    });

    it('R-T-027-2 change 2, gathered: Tests: unknown opens no file named unknown at B and A, and the C read is not run at B; at C the result is unchanged', async () => {
      await passingTask({ committed: { unknown: "it('unrelated', () => {});\n" } });
      await write(`${TASK}/task.md`, TASK_MD.replace('Tests: src/a.test.ts', 'Tests: unknown'));
      await owner();
      await setStatus('accepted', 'A');
      const facts = (await gatherFacts(repo, T, '2026-11-30T12:00:00.000Z'))!;
      expect([...facts.traceDepth.testFiles.keys()]).toEqual([]);
      expect(facts.tests.size).toBe(0);
      const a = await traceCheck();
      expect(a).toMatchObject({ result: 'unknown', ids: [] });
      await setStatus('accepted', 'C');
      expect((await gatherFacts(repo, T, '2026-11-30T12:00:00.000Z'))!.tests.get('unknown')).toBe("it('unrelated', () => {});\n");
      expect((await traceCheck()).ids).toEqual([`${T}:trace:LLR-901`]); // LLR-011 reads the file named unknown, as before (P-1)
    });

    it('LLR-051 P-1: at C the trace file is LLR-011\'s, byte for byte; an unreadable Level adds one line', async () => {
      await passingTask();
      const C_FILE = [
        '# Trace — T-9 (level C: task → test)', '',
        'Written by `asdlc trace`; rewritten at each run. A link is a fact: the test file names the requirement. It is not',
        'proof that the test\'s assertions check it; the trace verifier judges that.', '',
        '| Requirement | Test files naming it | Link |', '|---|---|---|',
        '| T-9 (the task) | src/a.test.ts | linked |',
        '| LLR-901 | src/a.test.ts | linked |', '',
      ].join('\n');
      await runTrace({ root: repo, task: T });
      expect(await read(TRACE_FILE)).toBe(C_FILE);
      await write(`${TASK}/status.md`, 'State: accepted\nLevel: Z\n');
      await runTrace({ root: repo, task: T });
      expect(await read(TRACE_FILE)).toBe(C_FILE.replace('(level C: task → test)\n\n', '(level C: task → test)\n\nLevel could not be read: the level-C links only\n\n'));
    });
  });
});
