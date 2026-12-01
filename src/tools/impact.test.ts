/**
 * T-025: `asdlc impact` on temporary git repositories (LLR-041, LLR-043; DDD-002 D-3, D-4). The fixture is LLR-031's
 * modules with the task's `Start commit` S at the first commit.
 */
import { execFile as execFileCallback } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readdir, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { readCandidateChanges } from '../adapters/lexmap/git-working-tree.js';
import { readImpactFile } from '../core/impact.js';
import { runImpact } from './impact.js';

const execFile = promisify(execFileCallback);
const T = 'T-9';
const TASK = `process/output/tasks/${T}`;
const IMPACT = `process/verification/trace/${T}-impact.md`;

describe('impact (T-025)', () => {
  let repo = '';
  let start = '';
  const write = async (rel: string, text: string): Promise<void> => { await mkdir(join(repo, rel, '..'), { recursive: true }); await writeFile(join(repo, rel), text); };
  const git = (...args: string[]): Promise<{ stdout: string }> => execFile('git', ['-C', repo, ...args]);
  const impact = () => runImpact({ root: repo, task: T });
  const file = (): Promise<string> => readFile(join(repo, IMPACT), 'utf-8');
  const changedSection = (text: string): string => text.slice(text.indexOf('Changed files:'), text.indexOf('Limits of the graph'));

  async function fixture(status = (s: string) => `State: built\nLevel: B\nOwner: none\nStart commit: ${s}\n\nLog:\n- proposed\n`): Promise<void> {
    await execFile('git', ['init', '-q', repo]);
    await git('config', 'user.email', 't@example.com');
    await git('config', 'user.name', 't');
    await write('src/a/x.ts', 'export const settleLedgerEntry = (): number => 2;\n');
    await write('src/a/b/w.ts', "import { settleLedgerEntry } from '../x';\nexport const w = settleLedgerEntry;\n");
    await write('lib/l.ts', "import { settleLedgerEntry } from '../src/a/x';\nexport const l = settleLedgerEntry;\n");
    await write('src/d/y.ts', "import { settleLedgerEntry } from '../a/x';\nexport const y = settleLedgerEntry;\n");
    await write('top.js', "import './lib/l';\n");
    await write('src/a/x.test.ts', "// LLR-901\nimport { settleLedgerEntry } from './x';\n");
    await write('docs/notes.md', 'Notes.\n');
    await write(`${TASK}/task.md`, '# T-9\n\nHLR: HLR-000\nFiles: src/\n\nA task.\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'S');
    start = (await git('rev-parse', 'HEAD')).stdout.trim();
    await write(`${TASK}/status.md`, status(start));
  }

  beforeEach(async () => { repo = await mkdtemp(join(tmpdir(), 'T-025-impact-')); });
  afterEach(async () => { await chmod(join(repo, 'src/c/r.test.ts'), 0o644).catch(() => undefined); await rm(repo, { recursive: true, force: true }); });

  it('LLR-041: committed, uncommitted and untracked changes; process/output/ and process/verification/ left out', async () => {
    await fixture();
    await write('src/a/x.ts', 'export const settleLedgerEntry = (): number => 3;\n');
    await git('commit', '-qam', 'edit x');
    await write('src/d/y.ts', "import { settleLedgerEntry } from '../a/x';\nexport const y = settleLedgerEntry; // edited\n");
    await write('src/a/x2.test.ts', "import './x';\n");
    await write('docs/notes.md', 'Notes, edited.\n');
    await write('process/output/llr/LLR-001.md', 'Task: T-9\n');
    await write(IMPACT, 'an old impact file\n');
    const o = await impact();
    expect(o.code).toBe(0);
    const text = await file();
    expect(changedSection(text).trim().split('\n')).toEqual([
      'Changed files: 4',
      '- docs/notes.md — names no module',
      '- src/a/x.ts — source file, module src/a',
      '- src/a/x2.test.ts — test file',
      '- src/d/y.ts — source file, module src/d',
    ]);
    expect(text).toMatch(/\*\*I-1\*\* — touched module src\/a: /);
    expect(text).toMatch(/\*\*I-2\*\* — touched module src\/d: /);
    expect(text).toContain(`the start commit ${start} → the working tree`);
    // R-T-025-1, change 7: standard output is the file's bytes; the location goes to standard error.
    expect(o.text).toBe(text);
    expect(o.note).toBe(`Written to ${IMPACT}.\n`);
  });

  it('LLR-041 and B-T-025-1: a pure rename is its old path deleted and its new path added; a module whose files are all deleted is touched', async () => {
    await fixture();
    await git('mv', 'src/a/x.ts', 'src/e/x.ts').catch(async () => { await mkdir(join(repo, 'src/e')); await git('mv', 'src/a/x.ts', 'src/e/x.ts'); });
    await git('rm', '-q', 'src/d/y.ts'); // staged: a deletion only in the tree is still in git's index (ledger, T-023)
    await impact();
    const text = await file();
    expect(changedSection(text)).toContain('- src/a/x.ts (deleted) — source file, module src/a');
    expect(changedSection(text)).toContain('- src/e/x.ts — source file, module src/e');
    expect(changedSection(text)).toContain('- src/d/y.ts (deleted) — source file, module src/d');
    expect(text).toContain('touched module src/d: not in the graph (new, or every source file deleted); changed: src/d/y.ts (deleted); no dependent');
    expect(text).toContain('test src/a/x.test.ts: imports src/a/x.ts (deleted); requirements: LLR-901');
  });

  it('REQ-3: no change since S → "no change since", no fact item, exactly the hint item', async () => {
    await fixture();
    await impact();
    const text = await file();
    expect(text).toContain(`No change since the start commit ${start}.`);
    expect(readImpactFile(text)).toMatchObject({ items: 1, ids: [{ n: 1, line: expect.stringMatching(/^lexical hints/) }] });
  });

  it('LLR-041: an unreadable Start commit, and a directory with no .git, give Items: unknown and exit 0; no Start commit line takes HEAD', async () => {
    await fixture(() => 'State: built\nLevel: B\nStart commit: zzz\n');
    expect((await impact()).code).toBe(0);
    expect(await file()).toContain('The impact set is unknown: start commit zzz is not a commit in this repository.');
    expect(readImpactFile(await file()).items).toBe('unknown');
    await write(`${TASK}/status.md`, 'State: built\nLevel: B\n');
    await impact();
    expect(await file()).toContain('The change: HEAD (no start commit recorded) → the working tree');
    await rm(join(repo, '.git'), { recursive: true, force: true });
    expect((await impact()).code).toBe(0);
    expect(await file()).toMatch(/The impact set is unknown: (the file list is unknown \(git|git could not list)/);
  });

  it('REQ-1: an unreadable test file is an item whose link is unknown, never "requirements: none"', async () => {
    if (process.getuid?.() === 0) return; // root reads a mode-000 file
    await fixture();
    await write('src/c/r.test.ts', "// LLR-902\nimport '../a/x';\n");
    await chmod(join(repo, 'src/c/r.test.ts'), 0o000);
    await impact();
    const text = await file();
    expect(text).toMatch(/test src\/c\/r\.test\.ts: (changed; requirements: not read|its link to the change is unknown: could not be read \(EACCES[^)]*\); requirements: not read)/);
    expect(text).toMatch(/Linked tests may be incomplete: 1 test file could not be read, parsed or resolved \(I-\d+\)\./);
  });

  it('LLR-043: two runs with nothing changed write the same bytes; the earlier impact file is neither a changed file nor a hint row', async () => {
    await fixture();
    await write('src/a/x.ts', 'export const settleLedgerEntry = (): number => 3; // settleLedgerEntry\n');
    await impact();
    const first = await file();
    await impact();
    expect(await file()).toBe(first);
    expect(first).not.toContain(`- ${IMPACT}`);
    expect(first.slice(first.indexOf('## Hints'))).not.toContain(IMPACT);
    expect(first).not.toMatch(/built in [\d.]+ s/);
  });

  it('LLR-043: a task id that is not a plain name, or a task with no record, exits 2 and writes nothing', async () => {
    await fixture();
    expect(await runImpact({ root: repo, task: 'a/b' })).toMatchObject({ code: 2 });
    expect(await runImpact({ root: repo, task: 'T-404' })).toMatchObject({ code: 2, text: '', note: expect.stringContaining('no task record') });
    expect(await stat(join(repo, 'process/verification')).then(() => true, () => false)).toBe(false);
  });
});

describe('impact, revise round 1 (R-T-025-1)', () => {
  let repo = '';
  let start = '';
  const write = async (rel: string, text: string): Promise<void> => { await mkdir(join(repo, rel, '..'), { recursive: true }); await writeFile(join(repo, rel), text); };
  const git = (...args: string[]): Promise<{ stdout: string }> => execFile('git', ['-C', repo, ...args]);
  const impact = () => runImpact({ root: repo, task: T });
  const file = (): Promise<string> => readFile(join(repo, IMPACT), 'utf-8');
  const locked: string[] = [];
  const lockDown = async (rel: string): Promise<void> => { await chmod(join(repo, rel), 0o000); locked.push(rel); };
  const isRoot = process.getuid?.() === 0; // root reads a mode-000 file

  async function fixture(): Promise<void> {
    await execFile('git', ['init', '-q', repo]);
    await git('config', 'user.email', 't@example.com');
    await git('config', 'user.name', 't');
    await write('src/a/x.ts', 'export const settleLedgerEntry = (): number => 2;\n');
    await write('src/a/b/w.ts', "import { settleLedgerEntry } from '../x';\nexport const w = settleLedgerEntry;\n");
    await write(`${TASK}/task.md`, '# T-9\n\nHLR: HLR-000\nFiles: src/\n\nA task.\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'S');
    start = (await git('rev-parse', 'HEAD')).stdout.trim();
    await write(`${TASK}/status.md`, `State: built\nLevel: B\nStart commit: ${start}\n`);
  }

  beforeEach(async () => { repo = await mkdtemp(join(tmpdir(), 'T-025-impact-r1-')); await fixture(); });
  afterEach(async () => {
    for (const rel of locked.splice(0)) await chmod(join(repo, rel), 0o755).catch(() => undefined);
    await rm(repo, { recursive: true, force: true });
  });

  it('change 2: an unreadable finding, findings folder and failure-modes file are reported as unreadable, never as absent', async () => {
    if (isRoot) return;
    await write('src/a/x.ts', 'export const settleLedgerEntry = (): number => 3;\n');
    await write('process/output/findings/F-001.md', 'Task: T-9\nStatus: open\n\n# Readable\n');
    await write('process/output/findings/F-002.md', 'Task: T-9\nStatus: open\n\n# Unreadable\n');
    await write('process/output/findings/F-003.md', 'Task: T-9\nStatus: unknown\n\n# Status unknown\n');
    await write('process/input/failure-modes/src.md', '## Mode\n\nSeverity: B\n');
    await lockDown('process/output/findings/F-002.md');
    await lockDown('process/input/failure-modes/src.md');
    await impact();
    let text = await file();
    expect(text).toMatch(/- process\/output\/findings\/F-002\.md: could not be read \(EACCES[^)]*\); whether it is a related open finding cannot be told/);
    expect(text).toMatch(/finding F-001 .*Readable — names T-9/);
    expect(text).toMatch(/finding F-003 .*Status unknown — names T-9; Status could not be read/);
    expect(text).toMatch(/failure modes process\/input\/failure-modes\/src\.md \(for src\/a\): could not be read \(EACCES/);
    expect(text).not.toContain('No failure-modes file for src/a');
    await lockDown('process/output/findings');
    await impact();
    text = await file();
    expect(text).toMatch(/- process\/output\/findings\/: could not be listed \(EACCES/);
  });

  it('change 2: a status.md that cannot be read gives Items: unknown and exit 0; an absent one exits 2', async () => {
    if (isRoot) return;
    await lockDown(`${TASK}/status.md`);
    const o = await impact();
    expect(o.code).toBe(0);
    expect(await file()).toMatch(/The impact set is unknown: process\/output\/tasks\/T-9\/status\.md could not be read \(EACCES/);
  });

  it('change 3: a trace folder or an impact file that is a link is not written through; the target stays unchanged', async () => {
    await write('process/input/hlr/HLR-000.md', '# HLR-000\n');
    await mkdir(join(repo, 'process/verification'), { recursive: true });
    await symlink(join(repo, 'process/input/hlr'), join(repo, 'process/verification/trace'));
    let o = await impact();
    expect(o).toMatchObject({ code: 2, text: '', note: expect.stringContaining('process/verification/trace is a symbolic link') });
    expect(await readdir(join(repo, 'process/input/hlr'))).toEqual(['HLR-000.md']);
    await rm(join(repo, 'process/verification/trace'));
    await mkdir(join(repo, 'process/verification/trace'));
    await symlink(join(repo, 'process/input/hlr/HLR-000.md'), join(repo, IMPACT));
    o = await impact();
    expect(o).toMatchObject({ code: 2, note: expect.stringContaining('is a symbolic link; it is not written through') });
    expect(await readFile(join(repo, 'process/input/hlr/HLR-000.md'), 'utf-8')).toBe('# HLR-000\n');
  });

  it('change 3: a finding or a source file that is a link into process/.local/ is not read; its text never reaches the impact set', async () => {
    await write('process/.local/transcripts/T-9-builder-1.md', 'T-9: the builder reasoned about secretBuilderReasoning at length.\n');
    await write('src/c/z.ts', 'export const secretBuilderReasoning = 1;\n');
    await git('add', '-A'); await git('commit', '-q', '-m', 'z');
    await write('src/a/x.ts', 'export const settleLedgerEntry = (): number => 3;\n');
    await mkdir(join(repo, 'process/output/findings'), { recursive: true });
    await symlink(join(repo, 'process/.local/transcripts/T-9-builder-1.md'), join(repo, 'process/output/findings/F-050.md'));
    await symlink(join(repo, 'process/.local/transcripts/T-9-builder-1.md'), join(repo, 'src/a/leak.ts'));
    await impact();
    const text = await file();
    expect(text).toMatch(/- process\/output\/findings\/F-050\.md: could not be read \(it resolves to process\/\.local\/transcripts\/T-9-builder-1\.md, a folder a reviewer never receives; not read\)/);
    expect(text).not.toMatch(/finding F-050/);
    expect(text).not.toContain('reasoned about');
    // the link's text is not read as a changed line: src/c/z.ts shares an identifier only with the transcript
    const hints = text.slice(text.indexOf('## Hints'));
    expect(hints).toContain('src/a/b/w.ts');
    expect(hints).not.toContain('secretBuilderReasoning');
    expect(hints).not.toContain('src/c/z.ts');
  });

  it('change 4 (F-033): run records and status.md of the task are not in the hints index; the same facts give the same bytes', async () => {
    await write('src/a/x.ts', 'export const settleLedgerEntryTwice = (): number => 3;\n');
    await impact();
    const first = await file();
    await write(`${TASK}/runs/T-9-reviewer-1.md`, 'Role: reviewer\n\n# Run T-9-reviewer-1\n\nsettleLedgerEntryTwice settleLedgerEntryTwice\n');
    await write(`${TASK}/status.md`, `State: built\nLevel: B\nStart commit: ${start}\nReviewer conversation: settleLedgerEntryTwice\n`);
    await impact();
    expect(await file()).toBe(first);
  });

  it('change 7: at the command line, standard output is the written file byte for byte; the location is on standard error', async () => {
    const cli = join(process.cwd(), 'src/cli/asdlc.ts');
    const { stdout, stderr } = await execFile(process.execPath, ['--import', 'tsx', cli, 'impact', '--task', T, '--root', repo], { cwd: process.cwd(), encoding: 'utf-8' });
    expect(stdout).toBe(await file());
    expect(stderr).toBe(`Written to ${IMPACT}.\n`);
  });
});

describe('readCandidateChanges options (DDD-002 D-3, B-T-025-1)', () => {
  let repo = '';
  beforeEach(async () => { repo = await mkdtemp(join(tmpdir(), 'T-025-changes-')); });
  afterEach(async () => { await rm(repo, { recursive: true, force: true }); });
  const git = (...args: string[]): Promise<{ stdout: string }> => execFile('git', ['-C', repo, ...args]);

  it('renames: false lists both paths of a pure rename and gives the moved lines as added text; excludeDirs leaves folders out', async () => {
    await execFile('git', ['init', '-q', repo]);
    await git('config', 'user.email', 't@example.com');
    await git('config', 'user.name', 't');
    await mkdir(join(repo, 'src'), { recursive: true });
    await writeFile(join(repo, 'src/users.ts'), 'export const loadUserLedger = 1;\n');
    await git('add', '-A');
    await git('commit', '-q', '-m', 'base');
    await git('mv', 'src/users.ts', 'src/accounts.ts');
    await mkdir(join(repo, 'process/verification'), { recursive: true });
    await writeFile(join(repo, 'process/verification/x.md'), 'loadUserLedger\n');
    const off = await readCandidateChanges(repo, 'HEAD', undefined, 0, { renames: false, excludeDirs: ['process/verification'] });
    expect(off.changedPaths).toEqual(['src/accounts.ts', 'src/users.ts']);
    expect(off.diffText).toContain('+export const loadUserLedger = 1;');
    expect(off.untracked.map((u) => u.path)).toEqual([]);
    const on = await readCandidateChanges(repo);
    expect(on.changedPaths).toEqual(['src/accounts.ts']);
    expect(on.untracked.map((u) => u.path)).toEqual(['process/verification/x.md']);
  });
});
