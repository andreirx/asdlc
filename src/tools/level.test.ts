/**
 * T-024: `asdlc level --task` on real git fixtures (LLR-036 … LLR-039; DDD-003 D-2, D-6 with B-T-024-1's conditions).
 * Every fixture is a temporary `T-024-*` directory, removed afterwards.
 */
import { execFile as execFileCallback } from 'node:child_process';
import { chmod, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { gatherLevelInput, runLevel } from './level.js';
import { readInside } from './impact.js';
import { realpath } from 'node:fs/promises';

const execFile = promisify(execFileCallback);
const git = async (cwd: string, ...args: string[]): Promise<string> => (await execFile('git', ['-C', cwd, ...args])).stdout;
const roots: string[] = [];
afterAll(async () => { for (const r of roots) await rm(r, { recursive: true, force: true }); });

const TASK = 'process/output/tasks/T-9';
/** Two modules: src/a, used by lib. */
const BASE: Record<string, string> = {
  'src/a/x.ts': 'export const x = 1;\n',
  'lib/u.ts': "import { x } from '../src/a/x.js';\nexport const u = x;\n",
  'src/critical/c.ts': 'export const c = 1;\n',
};
async function fixture(files: Record<string, string>, opts: { git?: boolean; level?: string; taskFiles?: string | null } = {}): Promise<string> {
  const repo = await mkdtemp(join(tmpdir(), 'T-024-'));
  roots.push(repo);
  const all: Record<string, string> = {
    ...files,
    [`${TASK}/status.md`]: `State: proposed\nLevel: ${opts.level ?? 'C'}\nOwner: none\n`,
    [`${TASK}/task.md`]: `# T-9\n\nHLR: HLR-000\n${opts.taskFiles === null ? '' : `Files: ${opts.taskFiles ?? 'src/a/x.ts'}\n`}\nThe task.\n`,
  };
  for (const [path, text] of Object.entries(all)) { await mkdir(dirname(join(repo, path)), { recursive: true }); await writeFile(join(repo, path), text); }
  if (opts.git !== false) {
    await git(repo, 'init', '-q'); await git(repo, 'config', 'user.email', 't@example.com'); await git(repo, 'config', 'user.name', 't');
    await git(repo, 'add', '-A'); await git(repo, 'commit', '-q', '-m', 'base');
  }
  return repo;
}
const write = async (repo: string, rel: string, text: string): Promise<void> => { await mkdir(dirname(join(repo, rel)), { recursive: true }); await writeFile(join(repo, rel), text); };
const level = async (repo: string, task = 'T-9') => runLevel({ root: repo, task });

describe('LLR-039: asdlc level --task', () => {
  it('lower, lowered by a decision, a decision of another task, a possible member, a raise', async () => {
    const repo = await fixture(BASE);
    const lower = await level(repo);
    expect(lower.code).toBe(0);
    expect(lower.text.split('\n')[0]).toBe('level — T-9: proposal B; recorded C.');
    expect(lower.text).toContain('src/a is used by lib');
    expect(lower.text).toContain('the recorded level is lower than the proposal, and no decision lowers it');
    await write(repo, 'process/input/decisions/DEC-001.md', 'Rules: gate T-9 merge approved, level T-9 = C\n\nLowered.\n');
    expect((await level(repo)).text).toContain('lowered by process/input/decisions/DEC-001.md (level T-9 = C)');
    await write(repo, 'process/input/decisions/DEC-001.md', 'Rules: level T-90 = C\n\nAnother task.\n');
    expect((await level(repo)).text).toContain('no decision lowers it');
    await write(repo, 'process/input/decisions/DEC-001.md', 'The owner lowers T-9 to C.\n');
    const possible = (await level(repo)).text;
    expect(possible).toContain('Recorded\n  unknown:');
    expect(possible).toContain('process/input/decisions/DEC-001.md: names T-9 and gives no readable Rules');
  });
  it('Level A: at least the proposal; Level unreadable: unknown, the proposal still printed', async () => {
    expect((await level(await fixture(BASE, { level: 'A' }))).text).toContain('the recorded level is at least the proposal');
    const z = (await level(await fixture(BASE, { level: 'Z' }))).text;
    expect(z.split('\n')[0]).toBe('level — T-9: proposal B; recorded unknown.');
    expect(z).toContain('the Level of status.md could not be read');
  });
  it('no Files: unknown; no git: unknown, exit 0', async () => {
    expect((await level(await fixture(BASE, { taskFiles: null }))).text).toContain('proposal unknown');
    const noGit = await level(await fixture(BASE, { git: false }));
    expect(noGit.code).toBe(0);
    expect(noGit.text).toMatch(/proposal unknown[\s\S]*the file list is unknown/);
  });
  it('command line: not a plain name → 2; an absent task → 0, one line; no --task → 2 and the usage', async () => {
    const repo = await fixture(BASE);
    expect((await runLevel({ root: repo, task: '../x' })).code).toBe(2);
    const absent = await runLevel({ root: repo, task: 'T-77' });
    expect(absent.code).toBe(0);
    expect(absent.text.trim().split('\n')).toHaveLength(1);
    const cli = join(process.cwd(), 'src/cli/asdlc.ts');
    const r = await execFile(process.execPath, ['--import', 'tsx', cli, 'level', '--root', repo]).then(() => ({ code: 0, stderr: '' }), (e: { code: number; stderr: string }) => ({ code: e.code, stderr: e.stderr }));
    expect(r.code).toBe(2);
    expect(r.stderr).toContain('asdlc level --task');
  });
  it('writes nothing; two runs give the same bytes', async () => {
    const repo = await fixture(BASE);
    const before = await git(repo, 'status', '--porcelain');
    const a = await level(repo); const b = await level(repo);
    expect(a.text).toBe(b.text);
    expect(await git(repo, 'status', '--porcelain')).toBe(before);
  });
  it('round 4 (REQ-6): a scope that contains an irreversible item proposes A; lowered by level T-9 = B', async () => {
    const repo = await fixture(BASE, { level: 'B', taskFiles: 'src/' });
    await write(repo, 'process/input/levels.md', '# Levels\n\nirreversible:\n  - src/critical/\n');
    const t = (await level(repo)).text;
    expect(t.split('\n')[0]).toBe('level — T-9: proposal A; recorded B.');
    expect(t).toContain('levels.md rule 1 (A): src/ and the irreversible: item src/critical/: the scope contains the item');
    expect(t).toContain('lower than the proposal, and no decision lowers it');
    await write(repo, 'process/input/decisions/DEC-002.md', 'Rules: level T-9 = B\n\nThe owner keeps B.\n');
    expect((await level(repo)).text).toContain('lowered by process/input/decisions/DEC-002.md (level T-9 = B)');
  });
  it('Files: . with the placeholder only: the reach rules decide, (paths) is listed as not a path', async () => {
    const repo = await fixture(BASE, { level: 'B', taskFiles: '.' });
    await write(repo, 'process/input/levels.md', 'irreversible:\n  - (paths)\n');
    const t = (await level(repo)).text;
    expect(t.split('\n')[0]).toBe('level — T-9: proposal B; recorded B.');
    expect(t).toContain('(paths): not read as a path (placeholder)');
  });
});

describe('LLR-037 through the reading: the failure-modes file', () => {
  it('a section with a severity is read and replaces reach', async () => {
    const repo = await fixture(BASE);
    await write(repo, 'process/input/failure-modes/src.md', '# src\n\n## Wrong value\nSeverity: C\n');
    const t = (await level(repo)).text;
    expect(t.split('\n')[0]).toBe('level — T-9: proposal C; recorded C.');
    expect(t).toContain('failure modes (C): process/input/failure-modes/src.md gives C for src/a');
  });
  it('B-T-024-1 (D-6): a failure-modes file that links to a sibling folder inside the repository is not read; impact\'s reading is unchanged', async () => {
    const repo = await fixture({ ...BASE, 'process/input/other/src.md': '## M\nSeverity: D\n' });
    await mkdir(join(repo, 'process/input/failure-modes'), { recursive: true });
    await symlink(join(repo, 'process/input/other/src.md'), join(repo, 'process/input/failure-modes/src.md'));
    const input = await gatherLevelInput(repo, 'T-9');
    const read = input.failureModes.get('process/input/failure-modes/src.md');
    expect(read).toMatchObject({ kind: 'unreadable' });
    expect(read?.kind === 'unreadable' && read.reason).toContain('outside process/input/failure-modes/');
    expect((await level(repo)).text).toMatch(/proposal at least B[\s\S]*severity unknown \(could not be read/);
    // Without `within`, readInside reads the same link as before (impact's behavior).
    expect(await readInside(await realpath(repo), repo, 'process/input/failure-modes/src.md')).toMatchObject({ kind: 'text' });
  });
});

describe('R-T-024-1 through the reading', () => {
  const asRoot = process.getuid?.() === 0; // root reads a mode-000 file
  const locked: string[] = [];
  afterAll(async () => { for (const p of locked) await chmod(p, 0o755).catch(() => undefined); });
  const lock = async (p: string): Promise<void> => { locked.push(p); await chmod(p, 0o000); };

  it('change 1: a CRLF levels.md gives the same proposal as its LF form', async () => {
    const repo = await fixture(BASE, { level: 'B', taskFiles: 'src/' });
    await write(repo, 'process/input/levels.md', '# Levels\r\n\r\nirreversible:\r\n  - src/critical/\r\n');
    expect((await level(repo)).text.split('\n')[0]).toBe('level — T-9: proposal A; recorded B.');
  });
  it('change 2: an unreadable status.md is named, not taken for an absent task', async () => {
    if (asRoot) return;
    const repo = await fixture(BASE);
    await lock(join(repo, TASK, 'status.md'));
    const t = (await level(repo)).text;
    expect(t).not.toContain('there is no task to judge');
    expect(t.split('\n')[0]).toBe('level — T-9: proposal B; recorded unknown.');
    expect(t).toContain(`${TASK}/status.md could not be read`);
  });
  it('change 2: an unreadable task.md makes the proposal unknown with its reason, not "names no Files"', async () => {
    if (asRoot) return;
    const repo = await fixture(BASE);
    await lock(join(repo, TASK, 'task.md'));
    const t = (await level(repo)).text;
    expect(t).toContain(`proposal unknown`);
    expect(t).toContain(`${TASK}/task.md could not be read`);
  });
  it('change 2: an unreadable decision, or an unlisted decisions folder, makes "no decision lowers it" unknown', async () => {
    if (asRoot) return;
    const repo = await fixture(BASE);
    await write(repo, 'process/input/decisions/DEC-019.md', 'Rules: level T-9 = C\n\nLowered.\n');
    expect((await level(repo)).text).toContain('lowered by process/input/decisions/DEC-019.md');
    await lock(join(repo, 'process/input/decisions/DEC-019.md'));
    const t = (await level(repo)).text;
    expect(t).toMatch(/Recorded\n  unknown: .*process\/input\/decisions\/DEC-019\.md could not be read/);
    await chmod(join(repo, 'process/input/decisions/DEC-019.md'), 0o644);
    await lock(join(repo, 'process/input/decisions'));
    expect((await level(repo)).text).toMatch(/Recorded\n  unknown: .*process\/input\/decisions could not be listed/);
  });
  it('change 2: a stat failure on a scope path is recorded as a fact, not read as "not a directory"', async () => {
    if (asRoot) return;
    const repo = await fixture(BASE, { taskFiles: 'locked/inner' });
    await mkdir(join(repo, 'locked'));
    await lock(join(repo, 'locked'));
    const input = await gatherLevelInput(repo, 'T-9');
    expect('unknown' in input.scope ? undefined : input.scope[0]).toMatchObject({ given: 'locked/inner', kindUnknown: expect.stringContaining('EACCES') });
  });
});
