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

/** The two command lines of a `diff` item (LLR-047): the item's lines that start so. */
const TRACKED_LINE = 'git -c core.quotePath=false diff ';
const UNTRACKED_LINE = 'git -c core.quotePath=false ls-files ';
const commandLine = (item: string, prefix: string): string => {
  const line = item.split('\n').find((l) => l.startsWith(prefix));
  if (line === undefined) throw new Error(`the diff item has no line starting "${prefix}":\n${item}`);
  return line;
};
/**
 * The change read the way a reviewer reads it (DDD-005 D-4): the item's two lines run with `sh -c` at the repository
 * root (a non-zero exit fails the test), then each listed untracked file as `--- untracked <path>` and its body.
 */
const readThroughCommands = async (repo: string, item: string): Promise<string> => {
  const tracked = (await execFile('sh', ['-c', commandLine(item, TRACKED_LINE)], { cwd: repo })).stdout;
  const names = (await execFile('sh', ['-c', commandLine(item, UNTRACKED_LINE)], { cwd: repo })).stdout.split('\n').filter((n) => n !== '');
  const bodies = await Promise.all(names.map(async (n) => `--- untracked ${n}\n${await readFile(join(repo, n), 'utf-8')}`));
  return tracked + bodies.join('\n');
};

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
    const item = review.files.find((f) => f.selector === 'diff')?.text ?? '';
    expect(item).not.toContain('settleOrder'); // LLR-047: the item names the change; the commands print it
    const diff = await readThroughCommands(repo, item);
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

describe("T-035: the reviewer's diff holds the changes in the task's Files (LLR-046)", () => {
  let repo = '';
  let c0 = '';
  const T = 'T-1';
  const put = async (rel: string, text: string): Promise<void> => { await mkdir(join(repo, rel, '..'), { recursive: true }); await writeFile(join(repo, rel), text); };
  const out = async (...args: string[]): Promise<string> => (await execFile('git', ['-C', repo, ...args])).stdout;
  const commitAll = async (message: string): Promise<string> => { await out('add', '-A'); await out('commit', '-q', '-m', message); return (await out('rev-parse', 'HEAD')).trim(); };
  /** `line` is the task's Files line, with its line end, or '' for none. */
  const setFiles = (line: string): Promise<void> => put(`process/output/tasks/${T}/task.md`, `# ${T}\n\nHLR: HLR-000\n${line}\nAcceptance: prose.\n`);
  /** LLR-047, DDD-005 D-4: `item` is what the pack holds; `text` is the change its two commands print in the fixture. */
  const diffOf = async (): Promise<{ path?: string; item: string; text: string; sha256?: string; notes: string[] }> => {
    const o = await orient({ root: repo, role: 'reviewer', task: T });
    const f = o.files.find((x) => x.selector === 'diff');
    const notes = o.missing.filter((m) => m.selector === 'diff').map((m) => m.note);
    if (f === undefined) return { item: '', text: '', notes };
    return { path: f.path, item: f.text, text: await readThroughCommands(repo, f.text), sha256: f.sha256, notes };
  };
  /** The item holds the two commands and no line of the change (LLR-047, the task's exit test). */
  const expectCommandsOnly = (item: string, markers: readonly string[]): void => {
    expect(item).toContain(`\n${TRACKED_LINE}`);
    expect(item).toContain(`\n${UNTRACKED_LINE}`);
    expect(item).toMatch(/^Change digest: [0-9a-f]{64}$/m);
    for (const m of markers) expect(item).not.toContain(m);
    expect(item).not.toMatch(/^diff --git /m);
  };
  const SCOPED_LINE = (): string => `(the commands that print the task's change since the start commit ${c0} in the task's Files; the change itself is not in this pack)`;
  const WHOLE_LINE = (): string => `(the commands that print the whole repository's change since the start commit ${c0}; the change itself is not in this pack)`;
  const NO_FILES = (): string => `task.md gives no path in Files: the diff holds the whole repository's changes since the start commit ${c0}`;
  const EDITS = ['A-EDIT', 'B-EDIT', 'X-EDIT', 'NEW-FILE', 'BAK-FILE'] as const;

  // At c0: src/a.ts, src/b.ts, docs/x.md, a file literally named src/*.ts. After c0: src/a.ts and docs/x.md edited and
  // committed, src/b.ts edited and not committed, src/new.ts and src/a.ts.bak added untracked (LLR-046, oracle 1).
  beforeEach(async () => {
    repo = await mkdtemp('/private/tmp/T-035-orient-');
    await git(repo, 'init', '-q'); await git(repo, 'config', 'user.email', 't@example.com'); await git(repo, 'config', 'user.name', 't');
    await init(repo);
    await put('src/a.ts', 'a1\n'); await put('src/b.ts', 'b1\n'); await put('docs/x.md', 'x1\n'); await put('src/*.ts', 'star1\n');
    await setFiles('Files: src/a.ts\n');
    await put(`process/output/tasks/${T}/status.md`, 'State: built\nLevel: C\nOwner: none\n\nLog:\n');
    await put('process/output/sessions/S-T-1-builder-1.md', 'Task: T-1\n\nsummary at c0\n');
    c0 = await commitAll('c0');
    await put(`process/output/tasks/${T}/status.md`, `State: built\nLevel: C\nOwner: none\nStart commit: ${c0}\n\nLog:\n`);
    await put('src/a.ts', 'A-EDIT\n'); await put('docs/x.md', 'X-EDIT\n');
    await commitAll('builder');
    await put('src/b.ts', 'B-EDIT\n'); await put('src/new.ts', 'NEW-FILE\n'); await put('src/a.ts.bak', 'BAK-FILE\n');
  });
  afterEach(async () => { await rm(repo, { recursive: true, force: true }); });

  it('Files: src/a.ts holds only the edit of src/a.ts, and the pack line says the diff is in the task\'s Files', async () => {
    const d = await diffOf();
    expect(d.text).toContain('+A-EDIT');
    for (const absent of EDITS.filter((e) => e !== 'A-EDIT')) expect(d.text).not.toContain(absent);
    expect(d.path).toBe(SCOPED_LINE());
    expectCommandsOnly(d.item, EDITS);
    expect(d.item).toContain(`\nBasis: ${c0} (the task's start commit)\n`);
    expect(d.item).toContain('\nFiles: src/a.ts\n');
    expect(d.notes).toEqual([]);
  });

  it('Files: src/ holds the changes under src/, committed, uncommitted and untracked, and not docs/x.md', async () => {
    await setFiles('Files: src/\n');
    const d = await diffOf();
    for (const present of ['A-EDIT', 'B-EDIT', 'NEW-FILE', 'BAK-FILE']) expect(d.text).toContain(present);
    expect(d.text).not.toContain('X-EDIT');
    expect(d.text).not.toContain('docs/x.md');
    expectCommandsOnly(d.item, [...EDITS, 'src/new.ts', 'src/b.ts']);
  });

  for (const [form, line] of [['no Files line', ''], ['Files: none', 'Files: none\n']] as const) {
    it(`${form}: the diff is the whole repository's, as before T-035, and the notice says so`, async () => {
      await setFiles(line);
      // B-T-036-1 on D-4: with no Files path to hide them, each excluded file is changed — a tracked session summary
      // changed since c0, an untracked one, an untracked file under process/.local/, and the task's status.md (the
      // Start commit line, changed since c0 in beforeEach).
      await put('process/output/sessions/S-T-1-builder-1.md', 'Task: T-1\n\nTRACKED-SUMMARY\n');
      await put('process/output/sessions/S-T-1-reviewer-1.md', 'Task: T-1\n\nUNTRACKED-SUMMARY\n');
      await put('process/.local/notes/local.md', 'LOCAL-FILE\n');
      const d = await diffOf();
      for (const present of EDITS) expect(d.text).toContain(present);
      for (const excluded of ['TRACKED-SUMMARY', 'UNTRACKED-SUMMARY', 'LOCAL-FILE', 'Start commit:']) expect(d.text).not.toContain(excluded);
      expect(d.path).toBe(WHOLE_LINE());
      expectCommandsOnly(d.item, EDITS);
      expect(d.item).toContain('\nFiles: none (task.md gives no path in Files: the whole repository)\n');
      expect(d.item).toContain(" -- '.' ");
      expect(d.notes).toEqual([NO_FILES()]);
    });
  }

  it('Files paths that no change lies under select nothing, without an error; a Files path is literal, never a glob', async () => {
    await setFiles('Files: docs/y.md src/*.ts ../outside /abs/path\n');
    const empty = await diffOf();
    expect(empty.path).toBeUndefined();
    expect(empty.notes).toEqual([`no change in the task's Files since the start commit ${c0} — no candidate`]);
    await put('src/*.ts', 'STAR-EDIT\n'); // the one file named src/*.ts
    const star = await diffOf();
    expect(star.text).toContain('+STAR-EDIT');
    for (const absent of EDITS) expect(star.text).not.toContain(absent);
    expectCommandsOnly(star.item, ['STAR-EDIT']);
    // D-5: the outside paths were left out of printed commands, so each is named once
    expect(star.notes).toEqual(['../outside', '/abs/path'].map((p) => `Files path ${p} lies outside the repository: left out of the commands`));
  });

  it('a Files path that is absolute or starts with .. is left out of the commands, with a notice; the commands still run (D-2 as corrected by B-T-036-1)', async () => {
    const absoluteInside = join(repo, 'src/b.ts'); // inside the repository, but not in git's form
    await setFiles(`Files: src/a.ts ../outside /abs/path ${absoluteInside} ..shared/x\n`);
    const d = await diffOf(); // readThroughCommands fails the test on a non-zero exit
    expect(d.text).toContain('+A-EDIT');
    expect(d.text).not.toContain('B-EDIT'); // the absolute path is not given to git
    expect(d.notes).toEqual(['../outside', '/abs/path', absoluteInside].map((p) => `Files path ${p} lies outside the repository: left out of the commands`));
    expect(d.item).toContain("':(literal)..shared/x'"); // a first component that only begins with .. stays
    expect(d.item).not.toContain(':(literal)../outside');
    expect(d.item).toContain(`\nFiles: src/a.ts ../outside /abs/path ${absoluteInside} ..shared/x\n`); // the Files line as task.md gives it
  });

  it("a Files path with a quote runs as printed in sh (D-3)", async () => {
    await put("src/it's.ts", 'QUOTE-FILE\n');
    await setFiles("Files: src/it's.ts\n");
    const d = await diffOf();
    expect(d.item).toContain(`':(literal)src/it'\\''s.ts'`);
    expect(d.text).toContain("--- untracked src/it's.ts\nQUOTE-FILE");
    expectCommandsOnly(d.item, ['QUOTE-FILE']);
  });

  it("the item's digest moves with the change and only with it (LLR-047 P-3)", async () => {
    const first = await diffOf();
    expect((await diffOf()).sha256).toBe(first.sha256);
    await put('src/a.ts', 'A-EDIT again\n');
    const moved = await diffOf();
    expect(moved.sha256).not.toBe(first.sha256);
    expect(moved.path).toBe(first.path);
  });

  it('a task status file under Files is never in the diff, tracked or untracked, scoped or not; other files there are', async () => {
    await put('process/output/tasks/T-2/status.md', 'State: proposed\nUNTRACKED-STATUS\n');
    await put('process/output/tasks/T-2/notes.md', 'NOTES-FILE\n');
    await setFiles('Files: process/output/tasks/\n');
    const scoped = await diffOf();
    expect(scoped.text).toContain(`process/output/tasks/${T}/task.md`); // changed and tracked
    expect(scoped.text).toContain('NOTES-FILE'); // untracked
    expect(scoped.text).not.toContain(`process/output/tasks/${T}/status.md`); // changed and tracked (Start commit line)
    expect(scoped.text).not.toContain('Start commit:');
    expect(scoped.text).not.toContain('UNTRACKED-STATUS');
    await setFiles('');
    const unscoped = await diffOf();
    expect(unscoped.text).toContain('NOTES-FILE');
    expect(unscoped.text).not.toContain('Start commit:');
    expect(unscoped.text).not.toContain('UNTRACKED-STATUS');
  });
});
