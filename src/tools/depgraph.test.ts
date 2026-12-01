/**
 * T-023: `depgraph` on real git fixtures (LLR-031 … LLR-035; DDD-001 D-1, D-3 with B-T-023-1's correction), and
 * `orient`'s `depslice` selector. Every fixture is a temporary `T-023-*` directory, removed afterwards.
 */
import { execFile as execFileCallback } from 'node:child_process';
import { chmod, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir, userInfo } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';
import { depgraph, depgraphAround, inside, readSourceFacts } from './depgraph.js';
import { init } from './init.js';
import { orient, renderAccounting } from './orient.js';
import { ROLES, type Level, type Role } from '../core/task.js';
import { SCOPE } from '../core/depgraph.js';
import { accountingInputs, builderSliceRows } from '../core/run-record.js';

const execFile = promisify(execFileCallback);
const git = async (cwd: string, ...args: string[]): Promise<string> => (await execFile('git', ['-C', cwd, ...args])).stdout;

async function repoWith(files: Record<string, string>, commit = true): Promise<string> {
  const repo = await mkdtemp(join(tmpdir(), 'T-023-'));
  await git(repo, 'init', '-q'); await git(repo, 'config', 'user.email', 't@example.com'); await git(repo, 'config', 'user.name', 't');
  for (const [path, text] of Object.entries(files)) { await mkdir(dirname(join(repo, path)), { recursive: true }); await writeFile(join(repo, path), text); }
  if (commit) { await git(repo, 'add', '-A'); await git(repo, 'commit', '-q', '-m', 'base', '--allow-empty'); }
  return repo;
}
const roots: string[] = [];
afterAll(async () => { for (const r of roots) await rm(r, { recursive: true, force: true }); });
async function fixture(files: Record<string, string>, commit = true): Promise<string> { const r = await repoWith(files, commit); roots.push(r); return r; }
const block = (text: string, module: string, lines = 4): string => {
  const all = text.split('\n');
  const at = all.indexOf(module);
  return at < 0 ? `(no block ${module})` : all.slice(at, at + lines).join('\n');
};

/** The fixture of LLR-031, with the edges of LLR-035's oracle: lib → src/a, src/d → src/a, src/a/b → src/a, top.js → lib. */
const LLR031: Record<string, string> = {
  'src/a/x.ts': 'export const x = 1;\n',
  'src/a/y.mjs': 'export const y = 2;\n',
  'src/a/b/z.ts': "import { x } from '../x.js';\nexport const z = x;\n",
  'src/a/x.test.ts': "import { x } from './x.js';\n",
  'src/c/__tests__/w.ts': "import { x } from '../../a/x.js';\n",
  'src/c/v.spec.js': "require('../a/x.js');\n",
  'lib/u.cjs': "const x = require('../src/a/x.js');\nmodule.exports = x;\n",
  'top.js': "const u = require('./lib/u.cjs');\n",
  'types/t.d.ts': 'export type T = number;\n',
  'docs/readme.md': '# docs\n',
  'dist/out.js': "require('../src/a/x.js');\n",
  '.gitignore': 'dist/\n',
};

describe('LLR-031 and LLR-034: the whole graph of a fixture repository', () => {
  let repo = '';
  beforeAll(async () => {
    repo = await fixture(LLR031);
    await mkdir(join(repo, 'src/d'), { recursive: true });
    await writeFile(join(repo, 'src/d/new.ts'), "import { x } from '../a/x.js';\n"); // untracked, not ignored
  });

  it('lists exactly the modules of the source files, counts the test files, and orders the blocks as strings', async () => {
    const text = await depgraph(repo);
    const modules = text.split('\n').filter((l) => /^\S/.test(l) && !/^(depgraph|Modules|Not followed|Incomplete)/.test(l));
    expect(modules).toEqual(['.', 'lib', 'src/a', 'src/a/b', 'src/d', 'types']);
    expect(text.split('\n')[0]).toBe(`depgraph — facts: module dependencies read from the import statements of the source files (7 source files read, 3 test files not read). ${SCOPE}`);
    expect(block(text, 'src/a')).toBe('src/a\n  depends on: none\n  used by: lib, src/a/b, src/d\n  reaches 4 of 5: ., lib, src/a/b, src/d');
    expect(block(text, 'types')).toBe('types\n  depends on: none\n  used by: none\n  reaches 0 of 5: none');
    expect(text).not.toContain('Incomplete:');
  });

  it('two runs give the same bytes and leave git status as it was', async () => {
    const before = await git(repo, 'status', '--porcelain');
    const [a, b] = [await depgraph(repo), await depgraph(repo)];
    expect(a).toBe(b);
    expect(await git(repo, 'status', '--porcelain')).toBe(before);
  });

  it('LLR-035: the slices of the oracle', async () => {
    const x = await depgraphAround(repo, ['src/a/x.ts']);
    expect(x.touched).toEqual(['src/a']);
    expect(x.text).toContain('\nsrc/a\n  used by: lib, src/a/b, src/d\n');
    expect(x.text).toContain('\nDirect dependents outside the touched modules: lib, src/a/b, src/d\n');
    const dir = await depgraphAround(repo, ['src/a']); // an existing directory
    expect(dir.touched).toEqual(['src/a', 'src/a/b']);
    expect(dir.text).toContain('\nDirect dependents outside the touched modules: lib, src/d\n');
    expect((await depgraphAround(repo, ['src/a/new.ts'])).touched).toEqual(['src/a']);
    const spec = await depgraphAround(repo, ['src/c/v.spec.js']);
    expect(spec.touched).toEqual([]);
    expect(spec.text).toContain('\nsrc/c/v.spec.js: names no module\n');
    const two = await depgraphAround(repo, ['lib/', 'docs']);
    expect(two.touched).toEqual(['lib']);
    expect(two.text).toContain('\nlib\n  used by: .\n');
    expect(two.text).toContain('\ndocs: names no module\n');
    expect((await depgraphAround(repo, [])).text).toBe(`depgraph --around — facts: no path was given. ${SCOPE}\n`);
    // R-T-023-1 change 3: a path with `..` segments names the module of the file it reaches; shown as given
    const dots = await depgraphAround(repo, ['src/d/../a/x.ts']);
    expect(dots.touched).toEqual(['src/a']);
    expect(dots.text).toContain('\nPaths: src/d/../a/x.ts\n');
    expect((await depgraphAround(repo, ['../outside.ts'])).text).toContain('\n../outside.ts: names no module\n');
  });

  it('R-T-023-1 change 2: a root that is not the repository root is reported, not graphed, in both forms', async () => {
    const sub = join(repo, 'src');
    const whole = await depgraph(sub);
    expect(whole).toMatch(/^depgraph — facts: .*\/src is not the root of its git repository \(the root is .+\); the graph is given for a repository root only\. No module is listed\. Scope: /);
    expect(whole).not.toContain('depends on');
    const slice = await depgraphAround(sub, ['a/x.ts']);
    expect(slice.kind).toBe('unknown');
    expect(slice.text).toMatch(/is not the root of its git repository .*; no path is matched to a module\. Scope: /);
  });
});

describe('LLR-032: the import forms, read by the parser', () => {
  it('each form with its target in another module gives the edge; the counterexamples give nothing', async () => {
    const repo = await fixture({
      'b/x.ts': 'export const x = 1; export type T = number;\n',
      'b/index.ts': 'export const i = 1;\n',
      'b/e.ts': 'export const e = 1;\n', 'b/q.ts': 'export = 1;\n', 'b/u.ts': 'export type U = 1;\n', 'b/t.ts': 'export type T = 1;\n',
      'b/late.ts': '', 'b/sub.ts': '', 'b/nest.ts': '', 'b/side.ts': '', 'b/req.ts': '', 'b/after.ts': '', 'b/multi.ts': 'export const m = 1;\n',
      'b/data.json': '{}\n',
      'a/forms.ts': [
        "import { x } from '../b/x.js';",
        "import type { U } from '../b/u.js';",
        "import '../b/side.js';",
        "export * from '../b/e.js';",
        "export type { T } from '../b/x.js';",
        "import q = require('../b/q');",
        "type TT = import('../b/t.js').T;",
        "const late = import('../b/late.js');",
        "const r = require('../b/req.js');",
        'import {',
        '  m,',
        "} from '../b/multi.js';",
        "import { i } from '../b';",
      ].join('\n') + '\n',
      'a/templates.ts': [
        'const s = `loaded: ${await import(\'../b/sub.js\')}`;',
        "const t = `changed id from '${id}' to '../b/x.js'`;",
        "const n = `${`${require('../b/nest.js')}`}`;",
        "const d = `${await import('../b/' + name)}`;",
        "const plain = \"from '../b/x.js'\";",
        "// import x from '../b/x.js';",
        "/** @type {import('../b/x.js').T} */",
        "const c = 1;",
      ].join('\n') + '\n',
      'a/jsx.tsx': "export const C = () => <p>don't stop</p>;\nimport { x } from '../b/after.js';\n",
      'a/regex.ts': "const r = /'/g; const s = 4 / 2 / 1;\nexport { r, s };\n",
      'a/backtick.ts': ['const a = import(`../b/x.js`);', 'const b = require(`../b/x.js`);', 'import y from `../b/x.js`;'].join('\n') + '\n',
      'a/bad.ts': "import j from '../b/data.json';\nimport g from '../b/gone.js';\nconst v = import(name);\nimport fs from 'node:fs';\nimport { parse } from 'csv-parse/sync';\n",
      'a/self.ts': "import { r } from './regex.js';\n",
    });
    const facts = await readSourceFacts(repo);
    if (facts.kind !== 'read') throw new Error('facts not read');
    const specs = (file: string): (string | null)[] => (facts.imports.get(file) ?? []).map((f) => f.specifier);
    expect(specs('a/forms.ts')).toEqual(['../b/x.js', '../b/u.js', '../b/side.js', '../b/e.js', '../b/x.js', '../b/q', '../b/t.js', '../b/late.js', '../b/req.js', '../b/multi.js', '../b']);
    expect((facts.imports.get('a/forms.ts') ?? []).find((f) => f.specifier === '../b/multi.js')?.line).toBe(10);
    expect(specs('a/templates.ts')).toEqual(['../b/sub.js', '../b/nest.js', null]);
    expect(specs('a/jsx.tsx')).toEqual(['../b/after.js']);
    expect(specs('a/regex.ts')).toEqual([]);
    expect(specs('a/backtick.ts')).toEqual([null, null, null]); // B-T-023-1: only a plain string literal is literal
    const text = await depgraph(repo);
    expect(block(text, 'a', 2)).toBe('a\n  depends on: b');
    expect(text).toContain("  a/bad.ts:1: '../b/data.json' resolves to no source file\n");
    expect(text).toContain("  a/bad.ts:2: '../b/gone.js' resolves to no source file\n");
    expect(text).toContain('  a/bad.ts:3: the specifier is not a single string literal\n');
    expect(text).toContain('  a/templates.ts:4: the specifier is not a single string literal\n');
    for (const line of [1, 2, 3]) expect(text).toContain(`  a/backtick.ts:${line}: the specifier is not a single string literal\n`);
    expect(text).toContain('  non-relative names: csv-parse/sync, node:fs\n');
    expect(text).toMatch(/\nIncomplete: 7 imports or files could not be resolved/);
    expect(text).not.toContain('\nNot resolved\n'); // every file parses without syntax errors
  });

  it('D-3: a file with a syntax error keeps its imports and is reported', async () => {
    const repo = await fixture({ 'b/x.ts': '', 'b/y.ts': '', 'a/broken.ts': "import { a } from '../b/x.js'\nconst = ;\nimport z from '../b/y.js';\n" });
    const text = await depgraph(repo);
    expect(block(text, 'b', 3)).toBe('b\n  depends on: none\n  used by: a');
    expect(text).toContain('\nNot resolved\n  a/broken.ts: read with syntax errors; its imports may be incomplete\n');
    expect(text).toMatch(/\nIncomplete: 1 import or file/);
  });
});

describe('LLR-034: unknown, empty and unreadable', () => {
  it('a directory with no git repository: the file list is unknown, no module is listed', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'T-023-nogit-')); roots.push(dir);
    await writeFile(join(dir, 'x.ts'), 'export {};\n');
    const text = await depgraph(dir);
    expect(text).toMatch(/^depgraph — facts: the file list is unknown \(git rev-parse --show-toplevel failed: .+\)\. No module is listed\. Scope: .+\n$/);
    expect(text).not.toMatch(/no modules/i);
    expect((await depgraphAround(dir, ['x.ts'])).kind).toBe('unknown');
    expect((await depgraphAround(dir, [])).text).toBe(`depgraph --around — facts: no path was given. ${SCOPE}\n`); // R-T-023-1 change 6
  });
  it('a repository with no source file says so', async () => {
    const repo = await fixture({ 'README.md': '# r\n', 'src/a.test.ts': '' });
    expect(await depgraph(repo)).toBe(`depgraph — facts: no TypeScript or JavaScript source file was found (1 test file not read). No module is listed. ${SCOPE}\n`);
    const docs = await depgraphAround(repo, ['docs/']); // R-T-023-1 change 6: an empty source list names no module for any path
    expect(docs.kind).toBe('no-source');
    expect(docs.text).toContain('\ndocs/: names no module\n');
  });
  const asRoot = userInfo().uid === 0;
  (asRoot ? it.skip : it)('an unreadable source file is under "Not resolved", counted, and its module still listed', async () => {
    const repo = await fixture({ 'a/m.ts': "import '../b/x.js';\n", 'b/x.ts': '', 'c/locked.ts': "import '../b/x.js';\n" });
    await chmod(join(repo, 'c/locked.ts'), 0o000);
    try {
      const text = await depgraph(repo);
      expect(text).toMatch(/\nNot resolved\n {2}c\/locked\.ts: could not be read \(EACCES: permission denied\)\n/);
      expect(text).toMatch(/\nIncomplete: 1 import or file/);
      expect(block(text, 'c', 2)).toBe('c\n  depends on: none');
      expect(text).toContain('(2 source files read, 0 test files not read)'); // R-T-023-1 change 4: three listed, two read
      const slice = await depgraphAround(repo, ['c/locked.ts']);
      expect(slice.touched).toEqual(['c']);
      expect(slice.text).toContain('(2 source files read, 0 test files not read)');
      expect(slice.text).toMatch(/\nIncomplete: 1 import or file/);
    } finally { await chmod(join(repo, 'c/locked.ts'), 0o644); }
  });
});

describe('R-T-023-1 change 1: no read outside the repository', () => {
  it('a listed source file that resolves outside the repository is not read; its module is listed; the output is incomplete', async () => {
    const outside = await mkdtemp(join(tmpdir(), 'T-023-outside-')); roots.push(outside);
    await writeFile(join(outside, 'secret.ts'), "import '../b/x.js';\nexport const leaked = 'OUTSIDE-TEXT';\n");
    const repo = await fixture({ 'b/x.ts': '', 'a/m.ts': "import '../b/x.js';\n" }, false);
    await mkdir(join(repo, 'c'));
    await symlink(join(outside, 'secret.ts'), join(repo, 'c/link.ts'));
    await git(repo, 'add', '-A'); await git(repo, 'commit', '-q', '-m', 'base');
    const facts = await readSourceFacts(repo);
    if (facts.kind !== 'read') throw new Error('facts not read');
    expect(facts.imports.has('c/link.ts')).toBe(false);
    expect(facts.unreadable).toEqual([{ path: 'c/link.ts', reason: 'it resolves outside the repository; not read' }]);
    const text = await depgraph(repo);
    expect(block(text, 'b', 3)).toBe('b\n  depends on: none\n  used by: a'); // the outside file's import is not an edge
    expect(text).toContain('\nc\n  depends on: none');
    expect(text).toContain('  c/link.ts: could not be read (it resolves outside the repository; not read)\n');
    expect(text).toMatch(/\nIncomplete: 1 import or file/);
    expect(text).toContain('(2 source files read, 0 test files not read)');
    const slice = await depgraphAround(repo, ['b/x.ts']);
    expect(slice.text).toMatch(/\nIncomplete: 1 import or file/);
    expect(slice.text).toContain('c/link.ts: could not be read (it resolves outside the repository; not read)');
  });
});

describe('R-T-023-2: the two path checks', () => {
  it('correction 1: only `..` as a path component is outside; `..shared` is an ordinary directory name', async () => {
    expect(inside('/repo', '/repo/src/x.ts')).toBe(true);
    expect(inside('/repo', '/repo/..shared/x.ts')).toBe(true);
    expect(inside('/repo', '/repo')).toBe(true);
    expect(inside('/repo', '/other/x.ts')).toBe(false);
    expect(inside('/repo', '/')).toBe(false);
    expect(inside('/repo/sub', '/repo/x.ts')).toBe(false); // `..` alone
    const repo = await fixture({ 'b/x.ts': '', '..shared/x.ts': "import '../b/x.js';\n" });
    const text = await depgraph(repo);
    expect(block(text, '..shared', 2)).toBe('..shared\n  depends on: b'); // read, and its edge is in the graph
    expect(text).not.toContain('resolves outside the repository');
    expect(text).not.toContain('Incomplete:');
    expect((await depgraphAround(repo, ['b/x.ts'])).text).toContain('\nb\n  used by: ..shared\n'); // and in the slice
  });

  it('correction 2: a root whose name ends in a space gives its graph; a missing root says it cannot be resolved; a subdirectory still gives none', async () => {
    const parent = await mkdtemp(join(tmpdir(), 'T-023-space-')); roots.push(parent);
    const repo = join(parent, 'repo ');
    await mkdir(join(repo, 'a'), { recursive: true }); await mkdir(join(repo, 'b'));
    await writeFile(join(repo, 'a/m.ts'), "import '../b/x.js';\n"); await writeFile(join(repo, 'b/x.ts'), '');
    await git(repo, 'init', '-q');
    const text = await depgraph(repo);
    expect(text.split('\n')[0]).toMatch(/^depgraph — facts: module dependencies read from .*\(2 source files read/);
    expect(block(text, 'a', 2)).toBe('a\n  depends on: b');
    const missing = join(parent, 'T-023-no-such-directory');
    expect(await depgraph(missing)).toBe(`depgraph — facts: the file list is unknown (the root ${missing} cannot be resolved (ENOENT: no such file or directory)). No module is listed. ${SCOPE}\n`);
    expect(await depgraph(missing)).not.toContain('git rev-parse');
    expect(await depgraph(join(repo, 'a'))).toMatch(/is not the root of its git repository/);
  });
});

describe("LLR-035: orient's depslice selector", () => {
  let repo = '';
  const task = async (files: string | undefined, level: Level = 'C'): Promise<void> => {
    await mkdir(join(repo, 'process/output/tasks/T-X'), { recursive: true });
    await writeFile(join(repo, 'process/output/tasks/T-X/task.md'), `# T-X\n\n${files === undefined ? '' : `Files: ${files}\n`}\nAcceptance: something.\n`);
    await writeFile(join(repo, 'process/output/tasks/T-X/status.md'), `State: designed\nLevel: ${level}\nOwner: none\n\nLog:\n- proposed\n`);
  };
  beforeAll(async () => {
    repo = await fixture({ 'a/use.ts': "const m = import('../b/' + name);\nimport p from 'node:path';\n", 'b/x.ts': "import fs from 'node:fs';\n", 'docs/readme.md': '# d\n' });
    await init(repo);
  });

  it('delivers one depslice item equal to the command output, labeled as facts, counted in the accounting', async () => {
    await task('b/x.ts');
    const args = { root: repo, role: 'builder' as const, task: 'T-X', purpose: 'implement' as const };
    const o = await orient(args);
    const items = o.files.filter((f) => f.selector === 'depslice');
    expect(items).toHaveLength(1);
    expect(items[0]!.path).toBe('(asdlc depgraph --around b/x.ts: facts)');
    expect(items[0]!.text).toBe((await depgraphAround(repo, ['b/x.ts'])).text);
    expect(items[0]!.text).toContain('\nb\n  used by: none\n');
    expect(items[0]!.text).toMatch(/\nIncomplete: 1 import or file/);
    expect(items[0]!.text).toContain('  a/use.ts:1: the specifier is not a single string literal\n');
    expect(o.missing.some((m) => m.selector === 'depslice')).toBe(false);
    expect(renderAccounting(args, o)).toContain('(asdlc depgraph --around b/x.ts: facts)');
  });
  it('the depslice row is in the accounting but not in what makes a builder request "the same" (LLR-008, DDD-001 entry)', async () => {
    await task('b/x.ts');
    const args = { root: repo, role: 'builder' as const, task: 'T-X', purpose: 'implement' as const };
    const before = renderAccounting(args, await orient(args));
    await writeFile(join(repo, 'b/new.ts'), "import { x } from './x.js';\n"); // what a builder run does: the slice changes
    const after = renderAccounting(args, await orient(args));
    await rm(join(repo, 'b/new.ts'));
    expect(after).not.toBe(before);
    expect(accountingInputs(after)).toBe(accountingInputs(before));
    expect(accountingInputs(before)).not.toContain(',depslice,');
    expect(builderSliceRows(after)).not.toBe(builderSliceRows(before)); // what run-role names in its notice
    // R-T-023-1 change 5: the exception is the builder's only; any other role compares the row like any row
    const asRole = (text: string, role: string): string => text.replace(/^builder,/gm, `${role},`);
    expect(accountingInputs(asRole(after, 'reviewer'))).not.toBe(accountingInputs(asRole(before, 'reviewer')));
    expect(accountingInputs(asRole(before, 'reviewer'))).toContain(',depslice,');
    expect(builderSliceRows(asRole(after, 'reviewer'))).toBe('');
  });
  it('reports, does not deliver, when the Files name no module, when there are no Files', async () => {
    await task('docs/');
    let o = await orient({ root: repo, role: 'builder', task: 'T-X', purpose: 'implement' });
    expect(o.files.some((f) => f.selector === 'depslice')).toBe(false);
    expect(o.missing).toContainEqual({ selector: 'depslice', note: 'the files in scope name no module of the graph' });
    await task(undefined);
    o = await orient({ root: repo, role: 'builder', task: 'T-X', purpose: 'implement' });
    expect(o.missing).toContainEqual({ selector: 'depslice', note: 'task.md names no Files' });
  });
  it('counterexample: no pack under any role or level reports "tools/depgraph not built yet"', async () => {
    await task('b/x.ts');
    for (const level of ['D', 'C', 'B', 'A'] as Level[]) {
      await task('b/x.ts', level);
      for (const role of ROLES as readonly Role[]) {
        const o = await orient({ root: repo, role, task: 'T-X', ...(role === 'bookkeeper' ? { record: 'process/output/tasks/T-X/task.md' } : {}) });
        expect(o.missing.map((m) => m.note).join('\n')).not.toContain('not built yet');
      }
    }
  });
});

describe("LLR-035: orient's depslice outside a git repository", () => {
  it('reports the unknown file list', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'T-023-nogit-orient-')); roots.push(dir);
    await mkdir(join(dir, 'process/output/tasks/T-X'), { recursive: true });
    await writeFile(join(dir, 'process/output/tasks/T-X/task.md'), '# T-X\n\nFiles: a.ts\n');
    await writeFile(join(dir, 'process/output/tasks/T-X/status.md'), 'State: designed\nLevel: C\nOwner: none\n');
    await mkdir(join(dir, 'process/prompts'), { recursive: true });
    await writeFile(join(dir, 'process/prompts/packs.md'), '| Role | D | C | B | A | Never |\n|---|---|---|---|---|---|\n| builder | task | depslice |  |  | other tasks |\n');
    const o = await orient({ root: dir, role: 'builder', task: 'T-X' });
    expect(o.missing.find((m) => m.selector === 'depslice')?.note).toMatch(/^the file list is unknown \(git rev-parse --show-toplevel failed: /);
  });
});
