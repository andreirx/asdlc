/**
 * T-002 exit check: init into a temporary repository, doctor it, and orient
 * real packs — a specification run, a revision run, a verifier, the bookkeeper,
 * the manager — plus prose-only and damaged-header records (never an error).
 */
import { execFile as execFileCallback } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { doctor, init } from './init.js';
import { parse } from 'csv-parse/sync';
import { orient, renderAccounting, renderOrientation, renderPackContent } from './orient.js';

const execFile = promisify(execFileCallback);
const git = (cwd: string, ...args: string[]): Promise<unknown> => execFile('git', ['-C', cwd, ...args]);

describe('init, doctor, orient on a temporary repository', () => {
  let repo = '';
  beforeAll(async () => {
    repo = await mkdtemp('/private/tmp/asdlc-T002-');
    await git(repo, 'init', '-q'); await git(repo, 'config', 'user.email', 't@example.com'); await git(repo, 'config', 'user.name', 't');
    await mkdir(join(repo, 'src'), { recursive: true });
    await writeFile(join(repo, 'src/orders.ts'), 'export function settleOrder() { return 1; }\n');
    await writeFile(join(repo, 'src/orders.test.ts'), 'test("settles", () => {});\n');
    await mkdir(join(repo, 'process/output/sessions'), { recursive: true });
    await writeFile(join(repo, 'process/output/sessions/S-build-T-001-1.md'), 'Task: T-001\n\nThe builder reasoned at length.\n');
    await git(repo, 'add', '-A'); await git(repo, 'commit', '-q', '-m', 'base');
  });
  afterAll(async () => { await rm(repo, { recursive: true, force: true }); });

  it('init produces the full tree with digests, keeps the owner\'s files on a second run, and doctor names the gaps', async () => {
    const first = await init(repo);
    expect(first.installed).toContain('AGENTS.md');
    expect(first.installed).toContain('process/PROCESS.md');
    expect(first.installed).toContain('process/prompts/roles/builder.md');
    expect(first.installed).toContain('.gitignore (rule added)');
    const version = await readFile(join(repo, 'process/VERSION'), 'utf-8');
    expect(version.split('\n').filter((l) => /^[0-9a-f]{64}\s+process\/prompts\//.test(l)).length).toBeGreaterThanOrEqual(11);
    await writeFile(join(repo, 'process/input/conception.md'), '# Conception\n\norders: src/ — the one module.\n');
    expect((await doctor(repo)).gaps.some((g) => g.startsWith('input/procedure.md is still the skeleton'))).toBe(true);
    const second = await init(repo);
    expect(second.kept).toContain('process/input/conception.md'); // the owner's edit survives
    expect(second.refreshed).toContain('process/prompts/roles/builder.md'); // the template's files are refreshed
    const d = await doctor(repo);
    expect(d.ok.some((l) => /^AGENTS\.md is \d+ lines \(limit 120\)$/.test(l))).toBe(true);
    expect(d.ok).toContain('no JSON or YAML under process/');
    expect(d.gaps.some((g) => g.startsWith('input/hlr'))).toBe(true);
    expect(d.gaps.some((g) => g.startsWith('input/conception.md'))).toBe(false);
    expect(d.ok.some((g) => /prompts match their recorded digests/.test(g))).toBe(true);
  });

  it('orient resolves a specification pack, a revision pack, a verifier pack, the bookkeeper and the manager', async () => {
    await mkdir(join(repo, 'process/input/hlr'), { recursive: true });
    await writeFile(join(repo, 'process/input/hlr/HLR-001-settle.md'), '# HLR-001 — orders settle\n\nAn order settles once.\n');
    await mkdir(join(repo, 'process/output/tasks/T-001'), { recursive: true });
    await writeFile(join(repo, 'process/output/tasks/T-001/task.md'), '# T-001 — settle twice\n\nHLR: HLR-001\nFiles: src/orders.ts\nTests: src/orders.test.ts\nMust not change: src/users.ts\n\nAcceptance: settleOrder is idempotent.\n');
    await writeFile(join(repo, 'process/output/tasks/T-001/status.md'), 'State: proposed\nLevel: C\nOwner: none\n\nLog:\n- 2026-11-29 proposed\n');
    await writeFile(join(repo, 'process/output/ledger/src.md'), '2026-11-29: orders are settled through settleOrder only.\n');
    // specification: builder at C writing the LLRs — the HLRs and the conception are in the pack
    const spec = await orient({ root: repo, role: 'builder', task: 'T-001', purpose: 'specify' });
    const specPaths = spec.files.map((f) => f.path);
    expect(specPaths).toEqual(expect.arrayContaining(['AGENTS.md', 'process/prompts/system.md', 'process/prompts/roles/builder.md', 'process/output/tasks/T-001/task.md', 'process/output/tasks/T-001/status.md', 'process/output/ledger/src.md', 'process/input/procedure.md', 'process/input/hlr/HLR-001-settle.md', 'process/input/conception.md']));
    expect(spec.missing.map((m) => m.selector)).toEqual(expect.arrayContaining(['llrs', 'hints']));
    // T-023 (LLR-035): src/orders.ts is a source file of this git repository, so the dependency slice is delivered
    expect(spec.files.filter((f) => f.selector === 'depslice').map((f) => f.path)).toEqual(['(asdlc depgraph --around src/orders.ts: facts)']);
    expect(spec.transitions.map((t) => t.to)).toEqual(['specified']);
    expect(spec.bytes).toBe(spec.files.reduce((n, f) => n + f.bytes, 0));
    const text = renderOrientation({ root: repo, role: 'builder', task: 'T-001', purpose: 'specify' }, spec);
    expect(text).toMatch(/^Role builder · task T-001 · state proposed · level C · purpose specify/);
    expect(text).toContain('Legal next transitions:\n  → specified');
    // context accounting: one CSV row per file, a total row, embedded in the orientation
    const csv = renderAccounting({ root: repo, role: 'builder', task: 'T-001', purpose: 'specify' }, spec);
    const rows = csv.trimEnd().split('\n');
    expect(rows[0]).toBe('role,task,purpose,selector,path,bytes,sha256');
    expect(rows.length).toBe(spec.files.length + 2);
    expect(rows[1]).toMatch(/^builder,T-001,specify,entry,AGENTS\.md,\d+,[0-9a-f]{64}$/);
    expect(rows[rows.length - 1]).toBe(`builder,T-001,specify,total,${spec.files.length} files,${spec.bytes},`);
    expect(text).toContain('```csv\n' + csv.trimEnd() + '\n```');
    expect(renderPackContent(spec)).toMatch(/^=== AGENTS\.md \(sha256:[0-9a-f]{64}\)\n/);
    // revision: the newest review and the open findings are in; the builder's own transcript never
    await mkdir(join(repo, 'process/verification/reviews'), { recursive: true });
    await writeFile(join(repo, 'process/verification/reviews/R-T-001-1.md'), 'Result: revise\n\nFirst.\n');
    await writeFile(join(repo, 'process/verification/reviews/R-T-001-2.md'), 'Result: revise\n\nSecond: settleOrder still settles twice.\n');
    await writeFile(join(repo, 'process/output/findings/F-001.md'), 'Task: T-001\nStatus: open\n\nThe test does not cover the second call.\n');
    await writeFile(join(repo, 'process/output/findings/F-002.md'), 'Task: T-001\nStatus: closed by R-T-001-2\n\nA closed finding.\n');
    await writeFile(join(repo, 'process/output/tasks/T-001/status.md'), 'State: revise\nLevel: C\nOwner: builder\n\nLog:\n- …\n');
    await writeFile(join(repo, 'src/orders.ts'), 'export function settleOrder() { return 2; }\n');
    const rev = await orient({ root: repo, role: 'builder', task: 'T-001', purpose: 'revise' });
    const revPaths = rev.files.map((f) => f.path);
    expect(revPaths).toContain('process/verification/reviews/R-T-001-2.md');
    expect(revPaths).not.toContain('process/verification/reviews/R-T-001-1.md');
    expect(revPaths).toContain('process/output/findings/F-001.md');
    expect(revPaths).not.toContain('process/output/findings/F-002.md');
    expect(rev.transitions.map((t) => t.to)).toEqual(['built']);
    // reviewer: the diff is a pack file; never the transcript, never a changed session summary (tracked or untracked)
    await writeFile(join(repo, 'process/output/sessions/S-build-T-001-1.md'), 'Task: T-001\n\nThe builder reasoned at length: SECRET-REASONING.\n');
    await writeFile(join(repo, 'process/output/sessions/S-build-T-001-2.md'), 'Task: T-001\n\nUNTRACKED-REASONING.\n');
    const review = await orient({ root: repo, role: 'reviewer', task: 'T-001' });
    const diff = review.files.find((f) => f.selector === 'diff')?.text ?? '';
    expect(diff).toContain('-export function settleOrder() { return 1; }');
    expect(diff).not.toContain('SECRET-REASONING');
    expect(diff).not.toContain('UNTRACKED-REASONING');
    expect(review.never).toMatch(/transcript/);
    expect(review.files.some((f) => f.path.includes('.local'))).toBe(false);
    // trace-verifier at C: the tests the task names
    const tv = await orient({ root: repo, role: 'trace-verifier', task: 'T-001' });
    expect(tv.files.map((f) => f.path)).toContain('src/orders.test.ts');
    expect(tv.missing.map((m) => m.selector)).toContain('trace');
    // bookkeeper: only the transcript it is given
    await mkdir(join(repo, 'process/.local/transcripts'), { recursive: true });
    await writeFile(join(repo, 'process/.local/transcripts/build-T-001-1.md'), '# build-T-001-1 · builder · claude\n\n- edit `src/orders.ts`\n');
    const bk = await orient({ root: repo, role: 'bookkeeper', task: 'T-001', run: 'build-T-001-1' });
    expect(bk.files.map((f) => f.path).filter((p) => !p.startsWith('process/prompts') && p !== 'AGENTS.md')).toEqual(['process/.local/transcripts/build-T-001-1.md']);
    expect((await orient({ root: repo, role: 'bookkeeper', task: 'T-001' })).missing.map((m) => m.note)).toContain('the bookkeeper needs --run <runId> or --record <path>');
    // manager: PROCESS.md, the task, open findings, the human's session words, no source
    await writeFile(join(repo, 'process/input/human-2026-11-30-09-24.txt'), 'keep the bookkeeper\n');
    const mg = await orient({ root: repo, role: 'manager', task: 'T-001' });
    expect(mg.files.map((f) => f.path)).toEqual(expect.arrayContaining(['process/PROCESS.md', 'process/output/tasks/T-001/status.md', 'process/output/findings/F-001.md', 'process/input/human-2026-11-30-09-24.txt']));
    expect(mg.files.some((f) => f.path.startsWith('src/'))).toBe(false);
  });

  it('a path a record names is delivered only from inside the repository; each missing reference is reported', async () => {
    await writeFile(join(repo, '..', 'outside-' + repo.split('/').pop() + '.txt'), 'OUTSIDE\n');
    const outsideRel = '../outside-' + repo.split('/').pop() + '.txt';
    await symlink(join(repo, '..', 'outside-' + repo.split('/').pop() + '.txt'), join(repo, 'src/link.ts'));
    await mkdir(join(repo, 'process/output/tasks/T-004'), { recursive: true });
    await writeFile(join(repo, 'process/output/tasks/T-004/task.md'), `HLR: HLR-001, HLR-099\nFiles: src/orders.ts\nTests: ${outsideRel} src/link.ts src/missing.test.ts src/orders.test.ts\n\nProse.\n`);
    await writeFile(join(repo, 'process/output/tasks/T-004/status.md'), 'State: built\nLevel: B\n\nLog:\n');
    const cv = await orient({ root: repo, role: 'coverage-verifier', task: 'T-004' });
    const delivered = cv.files.map((f) => f.path);
    expect(delivered).toContain('src/orders.test.ts');
    expect(delivered).not.toContain(outsideRel);
    expect(delivered).not.toContain('src/link.ts');
    expect(cv.files.some((f) => f.text.includes('OUTSIDE'))).toBe(false);
    const notes = cv.missing.map((m) => m.note);
    expect(notes).toContain(`${outsideRel} resolves outside the repository — not delivered`);
    expect(notes).toContain('src/link.ts resolves outside the repository — not delivered');
    expect(notes).toContain('src/missing.test.ts not found');
    // one HLR exists, one does not: the first is delivered, the second reported by name
    const rv = await orient({ root: repo, role: 'reviewer', task: 'T-004' });
    expect(rv.files.map((f) => f.path)).toContain('process/input/hlr/HLR-001-settle.md');
    expect(rv.missing.map((m) => m.note)).toContain('no file under process/input/hlr for HLR-099');
  });

  it('the accounting CSV round-trips through a CSV reader when a path holds a comma or a quote', async () => {
    await writeFile(join(repo, 'process/input/hlr/HLR-099-a,b "c".md'), 'An odd name.\n');
    const rv = await orient({ root: repo, role: 'reviewer', task: 'T-004' });
    const csv = renderAccounting({ root: repo, role: 'reviewer', task: 'T-004' }, rv);
    const rows = parse(csv, { columns: true }) as Record<string, string>[];
    expect(rows.length).toBe(rv.files.length + 1);
    for (const r of rows) expect(Object.keys(r)).toEqual(['role', 'task', 'purpose', 'selector', 'path', 'bytes', 'sha256']);
    expect(rows.map((r) => r.path)).toContain('process/input/hlr/HLR-099-a,b "c".md');
    expect(rows[rows.length - 1]).toMatchObject({ selector: 'total', bytes: String(rv.bytes) });
  });

  it('a prose-only status and a damaged header read as unknown; nothing fails', async () => {
    await mkdir(join(repo, 'process/output/tasks/T-002'), { recursive: true });
    await writeFile(join(repo, 'process/output/tasks/T-002/task.md'), 'Just prose about the task.\n');
    await writeFile(join(repo, 'process/output/tasks/T-002/status.md'), 'Someone is building this.\n');
    const prose = await orient({ root: repo, role: 'builder', task: 'T-002' });
    expect(prose.state).toBe('unknown'); expect(prose.level).toBe('unknown'); expect(prose.transitions).toEqual([]);
    expect(renderOrientation({ root: repo, role: 'builder', task: 'T-002' }, prose)).toContain('Legal next transitions: none (state unknown, level unknown)');
    await writeFile(join(repo, 'process/output/tasks/T-002/status.md'), 'State built\nLevel: C\n');
    const damaged = await orient({ root: repo, role: 'builder', task: 'T-002' });
    expect(damaged.state).toBe('unknown'); expect(damaged.level).toBe('unknown');
    const none = await orient({ root: repo, role: 'builder', task: 'T-999' });
    expect(none.missing.map((m) => m.selector)).toContain('task');
  });
});

describe('T-008: a record a selector gathers by a key, whose key cannot be read, is reported and not delivered (LLR-021)', () => {
  let repo = '';
  const T = 'T-9';
  const DIRS = { llrs: 'process/output/llr', design: 'process/output/design', summary: 'process/output/sessions', findings: 'process/output/findings', decisions: 'process/input/decisions' } as const;
  const put = async (rel: string, text: string): Promise<void> => { await mkdir(join(repo, rel, '..'), { recursive: true }); await writeFile(join(repo, rel), text); };
  /** The manager at level A loads all five keyed selectors (packs.md). */
  const pack = () => orient({ root: repo, role: 'manager', task: T });
  const possibleNote = (rel: string, key: string): string => `${rel} gives no readable ${key}; it may belong in this pack — not delivered (→ bookkeeper)`;
  const notesOf = (o: Awaited<ReturnType<typeof pack>>, selector: string): string[] => o.missing.filter((m) => m.selector === selector).map((m) => m.note);

  beforeEach(async () => {
    repo = await mkdtemp('/private/tmp/T-008-orient-');
    await git(repo, 'init', '-q');
    await init(repo);
    await put(`process/output/tasks/${T}/task.md`, `# ${T}\n\nHLR: HLR-000\nFiles: src/\n\nAcceptance: prose.\n`);
    await put(`process/output/tasks/${T}/status.md`, 'State: built\nLevel: A\nOwner: none\n\nLog:\n');
    for (const d of Object.values(DIRS)) await mkdir(join(repo, d), { recursive: true });
  });
  afterEach(async () => { await rm(repo, { recursive: true, force: true }); });

  // Each case: a readable member and a possible member, first with the possible one after it by name, then before it.
  const cases: { selector: keyof typeof DIRS; key: string; readable: [string, string]; unreadable: [string, string] }[] = [
    { selector: 'llrs', key: 'Task', readable: ['LLR-001.md', `Parent: HLR-000\nTask: ${T}\n\n# LLR-001\n`], unreadable: ['LLR-002.md', '# LLR-002 — prose only\n'] },
    { selector: 'design', key: 'Task', readable: ['DDD-001.md', `Task: ${T}\n\n# DDD-001\n`], unreadable: ['DDD-002.md', '# DDD-002 — prose only\n'] },
    { selector: 'summary', key: 'Task', readable: ['S-001.md', `Task: ${T}\n\n# S-001\n`], unreadable: ['S-002.md', '# S-002 — prose only\n'] },
    { selector: 'findings', key: 'Task', readable: ['F-001.md', `Task: ${T}\nStatus: open\n\n# F-001\n`], unreadable: ['F-002.md', '# F-002 — prose only, no Status\n'] },
    { selector: 'decisions', key: 'Rules', readable: ['DEC-001.md', `Rules: gate ${T} merge approved\n\nApproved.\n`], unreadable: ['DEC-002.md', `The owner approves the merge of ${T}.\n`] },
  ];
  for (const c of cases) {
    for (const swapped of [false, true]) {
      it(`${c.selector}: the readable record is delivered, the one with no readable ${c.key} is reported (${swapped ? 'it sorts first' : 'it sorts last'})`, async () => {
        const dir = DIRS[c.selector];
        // swapped: the unreadable text takes the first name, the readable text the second
        const [readableName, unreadableName] = swapped ? [c.unreadable[0], c.readable[0]] : [c.readable[0], c.unreadable[0]];
        await put(`${dir}/${readableName}`, c.readable[1]);
        await put(`${dir}/${unreadableName}`, c.unreadable[1]);
        const o = await pack();
        const delivered = o.files.filter((f) => f.selector === c.selector).map((f) => f.path);
        expect(delivered).toEqual([`${dir}/${readableName}`]);
        expect(notesOf(o, c.selector)).toEqual([possibleNote(`${dir}/${unreadableName}`, c.key)]);
        expect(o.files.some((f) => f.path === `${dir}/${unreadableName}`)).toBe(false);
        expect(renderAccounting({ root: repo, role: 'manager', task: T }, o)).not.toContain(`${dir}/${unreadableName}`);
        expect(renderOrientation({ root: repo, role: 'manager', task: T }, o)).toContain(`Not resolved (reported, not an error):`);
        expect(renderOrientation({ root: repo, role: 'manager', task: T }, o)).toContain(`  ${c.selector}: ${possibleNote(`${dir}/${unreadableName}`, c.key)}`);
      });
    }
  }

  it('findings: a finding with no readable Task that reads closed is not reported', async () => {
    await put(`${DIRS.findings}/F-003.md`, 'Status: closed by T-1\n\nProse.\n');
    const o = await pack();
    expect(notesOf(o, 'findings')).toEqual(['no open finding names this task or the process']);
  });

  it('decisions: a decision with no readable Rules whose text does not name the task is not reported', async () => {
    await put(`${DIRS.decisions}/DEC-003.md`, 'The owner chose Markdown over JSON (T-90 and T-9:trace are other ids).\n');
    const o = await pack();
    expect(notesOf(o, 'decisions')).toEqual(['no decision names this task']);
  });

  it('a selector with only a possible member gives both the "no … names this task" note and the possible-member entry', async () => {
    await put(`${DIRS.llrs}/LLR-002.md`, '# LLR-002 — prose only\n');
    const o = await pack();
    expect(notesOf(o, 'llrs')).toEqual(['no LLR names this task', possibleNote(`${DIRS.llrs}/LLR-002.md`, 'Task')]);
  });

  it('a record of another task with a readable key is neither delivered nor reported', async () => {
    await put(`${DIRS.llrs}/LLR-003.md`, 'Task: T-8\n\n# LLR-003\n');
    const o = await pack();
    expect(o.files.some((f) => f.path.endsWith('LLR-003.md'))).toBe(false);
    expect(notesOf(o, 'llrs')).toEqual(['no LLR names this task']);
  });
});
