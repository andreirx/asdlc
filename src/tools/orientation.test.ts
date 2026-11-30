/**
 * T-002 exit check: init into a temporary repository, doctor it, and orient
 * real packs — a specification run, a revision run, a verifier, the bookkeeper,
 * the manager — plus prose-only and damaged-header records (never an error).
 */
import { execFile as execFileCallback } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { doctor, init } from './init.js';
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
    expect(spec.missing.map((m) => m.selector)).toEqual(expect.arrayContaining(['llrs', 'depslice', 'hints']));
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
    await writeFile(join(repo, 'process/output/tasks/T-001/status.md'), 'State: revise\nLevel: C\nOwner: builder\n\nLog:\n- …\n');
    await writeFile(join(repo, 'src/orders.ts'), 'export function settleOrder() { return 2; }\n');
    const rev = await orient({ root: repo, role: 'builder', task: 'T-001', purpose: 'revise' });
    const revPaths = rev.files.map((f) => f.path);
    expect(revPaths).toContain('process/verification/reviews/R-T-001-2.md');
    expect(revPaths).not.toContain('process/verification/reviews/R-T-001-1.md');
    expect(revPaths).toContain('process/output/findings/F-001.md');
    expect(rev.transitions.map((t) => t.to)).toEqual(['built']);
    // reviewer: the diff is a pack file; never the transcript
    const review = await orient({ root: repo, role: 'reviewer', task: 'T-001' });
    expect(review.files.find((f) => f.selector === 'diff')?.text).toContain('-export function settleOrder() { return 1; }');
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
