/**
 * T-023: the pure policy of depgraph on plain facts (LLR-031 … LLR-035; DDD-001 D-2, D-3, D-4). No repository.
 */
import { buildGraph, graphModuleOf, isTestFile, modulesNamedBy, reachOf, renderAround, renderDepgraph, resolveRelative, SCOPE, type ImportFact, type SourceFacts } from './depgraph.js';

type Read = Extract<SourceFacts, { kind: 'read' }>;
/** Facts from `{ file: [specifier | null, …] }`; every import on its own line, numbered from 1. */
function facts(files: Record<string, (string | null)[]>, extra: Partial<Read> = {}): Read {
  const imports = new Map<string, ImportFact[]>(Object.entries(files).map(([f, specs]) => [f, specs.map((specifier, i) => ({ specifier, line: i + 1 }))]));
  return { kind: 'read', sourceFiles: Object.keys(files), testFileCount: 0, testFiles: [], imports, unreadable: [], syntaxErrors: [], ...extra };
}
const block = (text: string, module: string): string => {
  const lines = text.split('\n');
  const at = lines.indexOf(module);
  return lines.slice(at, at + 4).join('\n');
};

describe('LLR-031: test files and modules', () => {
  it('a test file is .test. or .spec. in its name, or under __tests__', () => {
    expect(['src/a/x.test.ts', 'src/c/v.spec.js', 'src/c/__tests__/w.ts'].map(isTestFile)).toEqual([true, true, true]);
    expect(['src/a/x.ts', 'src/testing/y.ts', 'src/a/contest.ts', '__tests__.ts'].map(isTestFile)).toEqual([false, false, false, false]);
  });
  it('the module is the directory that holds the file; a root file is in "."', () => {
    expect(['src/core/gate.ts', 'src/core/lexmap/lexmap.ts', 'top.js'].map(graphModuleOf)).toEqual(['src/core', 'src/core/lexmap', '.']);
  });
});

describe('LLR-032: resolution', () => {
  const sources = new Set(['b/x.ts', 'b/index.ts', 'a/y.js', 'c/index.mjs', 'top.ts']);
  it.each([
    ['a/u.ts', '../b/x.js', 'b/x.ts'],        // NodeNext .js names .ts
    ['a/u.ts', '../b', 'b/index.ts'],         // a directory, with index
    ['a/u.ts', './y.js', 'a/y.js'],           // the path itself, when it is a source file
    ['a/u.ts', '../b/x', 'b/x.ts'],           // extension appended
    ['a/u.ts', '../c', 'c/index.mjs'],
    ['a/u.ts', '..', undefined],              // the root holds no index file here
    ['a/u.ts', '../top', 'top.ts'],
    ['a/u.ts', '../b/data.json', undefined],  // not a source file
    ['a/u.ts', '../b/gone.js', undefined],
    ['a/u.ts', '../../outside.js', undefined], // leaves the repository
  ])('%s imports %s → %s', (from, spec, target) => {
    expect(resolveRelative(from, spec, sources)).toBe(target);
  });
  it('R-T-023-1 change 3: a specifier ending in / names the directory, never the file of the same name', () => {
    const both = new Set(['pkg.ts', 'pkg/index.ts', 'a/use.ts']);
    expect(resolveRelative('a/use.ts', '../pkg/', both)).toBe('pkg/index.ts');
    expect(resolveRelative('a/use.ts', '../pkg', both)).toBe('pkg.ts'); // the extensionless precedence is unchanged
    expect(resolveRelative('a/use.ts', '../pkg/.', both)).toBe('pkg/index.ts');
    expect(resolveRelative('a/use.ts', '../pkg/', new Set(['pkg.ts']))).toBeUndefined();
    expect(buildGraph(facts({ 'a/use.ts': ['../pkg/'], 'pkg.ts': [], 'pkg/index.ts': [] })).dependsOn.get('a')).toEqual(['pkg']);
  });
});

describe('LLR-032 and LLR-033: edges, dependents, reach', () => {
  it('a chain a → b → c', () => {
    const g = buildGraph(facts({ 'a/m.ts': ['../b/m.js'], 'b/m.ts': ['../c/m.js'], 'c/m.ts': [] }));
    expect(g.dependsOn.get('a')).toEqual(['b']);
    expect(g.usedBy.get('c')).toEqual(['b']);
    expect(reachOf(g, 'c')).toEqual(['a', 'b']);
    expect(reachOf(g, 'b')).toEqual(['a']);
    expect(reachOf(g, 'a')).toEqual([]);
    expect(block(renderDepgraph(facts({ 'a/m.ts': ['../b/m.js'], 'b/m.ts': ['../c/m.js'], 'c/m.ts': [] })), 'c'))
      .toBe('c\n  depends on: none\n  used by: b\n  reaches 2 of 2: a, b');
  });
  it('a cycle a → b → a with c → a ends, and nobody is in their own reach', () => {
    const g = buildGraph(facts({ 'a/m.ts': ['../b/m.js'], 'b/m.ts': ['../a/m.js'], 'c/m.ts': ['../a/m.js'] }));
    expect(reachOf(g, 'a')).toEqual(['b', 'c']);
    expect(reachOf(g, 'b')).toEqual(['a', 'c']);
  });
  it('a diamond lists each dependent once', () => {
    const g = buildGraph(facts({ 'a/m.ts': ['../b/m.js', '../c/m.js'], 'b/m.ts': ['../d/m.js'], 'c/m.ts': ['../d/m.js'], 'd/m.ts': [] }));
    expect(reachOf(g, 'd')).toEqual(['a', 'b', 'c']);
  });
  it('an import of the same module is no edge; non-relative names are listed once and give no edge', () => {
    const g = buildGraph(facts({ 'a/m.ts': ['./n.js', 'node:fs', 'csv-parse/sync'], 'a/n.ts': ['node:fs'] }));
    expect(g.dependsOn.get('a')).toEqual([]);
    expect(g.nonRelativeNames.get('a')).toEqual(['csv-parse/sync', 'node:fs']);
    expect(renderDepgraph(facts({ 'a/m.ts': ['./n.js', 'node:fs', 'csv-parse/sync'], 'a/n.ts': ['node:fs'] })))
      .toContain('  non-relative names: csv-parse/sync, node:fs\n');
  });
});

describe('LLR-034 (correction): scope and incompleteness', () => {
  const resolved = facts({ 'a/m.ts': ['../b/m.js'], 'b/m.ts': ['node:fs'] });
  it('every import resolved: the opening line holds the scope statement; no incompleteness line', () => {
    const text = renderDepgraph(resolved);
    expect(text.split('\n')[0]).toMatch(/^depgraph — facts: .*\. Scope: the lists cover relative imports resolved to source files; non-relative names/);
    expect(text).not.toContain('Incomplete:');
    expect(text).toContain('  unresolved or non-literal imports: none\n');
    expect(text).not.toContain('Not resolved');
  });
  it('one unresolved relative specifier: the incompleteness line before the first block, with 1; listed with file and line', () => {
    const text = renderDepgraph(facts({ 'a/m.ts': ['../b/m.js', '../b/gone.js'], 'b/m.ts': [] }));
    const lines = text.split('\n');
    expect(lines[1]).toMatch(/^Incomplete: 1 import or file could not be resolved/);
    expect(lines.indexOf('a')).toBeGreaterThan(1); // the first module block comes after it
    expect(text).toContain("  a/m.ts:2: '../b/gone.js' resolves to no source file\n");
  });
  it('a non-literal import elsewhere: b is used by a, b reaches a, both under the incompleteness line (LLR-033 oracle)', () => {
    const f = facts({ 'a/m.ts': ['../b/m.js'], 'b/m.ts': [], 'c/use.ts': [null] });
    const text = renderDepgraph(f);
    expect(block(text, 'b')).toBe('b\n  depends on: none\n  used by: a\n  reaches 1 of 2: a');
    expect(text).toMatch(/\nIncomplete: 1 import or file/);
    expect(text).toContain('  c/use.ts:1: the specifier is not a single string literal\n');
    expect(renderDepgraph(facts({ 'a/m.ts': ['../b/m.js'], 'b/m.ts': [], 'c/use.ts': [] }))).not.toContain('Incomplete:');
  });
  it('an unreadable file and a file with syntax errors are under "Not resolved" and counted (D-3); "read" counts the files read', () => {
    const f = facts({ 'a/m.ts': [], 'b/m.ts': [] }, { unreadable: [{ path: 'c/x.ts', reason: 'EACCES: permission denied' }], syntaxErrors: ['b/m.ts'], sourceFiles: ['a/m.ts', 'b/m.ts', 'c/x.ts'] });
    const text = renderDepgraph(f);
    expect(text).toContain('(2 source files read, 0 test files not read)'); // R-T-023-1 change 4: three listed, two read
    expect(renderAround(f, [{ given: 'c/x.ts', isExistingDirectory: false }]).text).toContain('(2 source files read, 0 test files not read)');
    expect(renderAround(f, [{ given: 'c/x.ts', isExistingDirectory: false }]).touched).toEqual(['c']);
    expect(text).toMatch(/\nIncomplete: 2 imports or files could not be resolved/);
    expect(text).toContain('\nNot resolved\n  c/x.ts: could not be read (EACCES: permission denied)\n  b/m.ts: read with syntax errors; its imports may be incomplete\n');
    expect(text).toContain('\nc\n  depends on: none'); // the unreadable file's module is still listed
  });
  it('the file list unknown, a root that is not the repository root, and no source file are said, with the scope statement; none says "no modules"', () => {
    const unknown = renderDepgraph({ kind: 'unknown', reason: 'git ls-files failed: fatal: not a git repository' });
    expect(unknown).toBe(`depgraph — facts: the file list is unknown (git ls-files failed: fatal: not a git repository). No module is listed. ${SCOPE}\n`);
    expect(renderDepgraph({ kind: 'not-root', root: 'src/core', repositoryRoot: '/r' }))
      .toBe(`depgraph — facts: src/core is not the root of its git repository (the root is /r); the graph is given for a repository root only. No module is listed. ${SCOPE}\n`);
    expect(renderDepgraph(facts({}, { testFileCount: 2 }))).toBe(`depgraph — facts: no TypeScript or JavaScript source file was found (2 test files not read). No module is listed. ${SCOPE}\n`);
    for (const t of [unknown, renderDepgraph(facts({}))]) expect(t).not.toMatch(/no modules/i);
  });
  it('the same facts give the same bytes, whatever the order they came in', () => {
    const a = facts({ 'b/m.ts': ['../a/m.js'], 'a/m.ts': [] });
    const b = facts({ 'a/m.ts': [], 'b/m.ts': ['../a/m.js'] });
    expect(renderDepgraph(a)).toBe(renderDepgraph(b));
  });
});

describe('LLR-035: the slice around paths', () => {
  const modules = ['.', 'lib', 'src/a', 'src/a/b', 'src/d', 'types'];
  it.each([
    [{ given: 'src/a/x.ts', isExistingDirectory: false }, ['src/a']],
    [{ given: 'src/a', isExistingDirectory: true }, ['src/a', 'src/a/b']],
    [{ given: 'src/a/', isExistingDirectory: false }, ['src/a', 'src/a/b']],
    [{ given: './src/a/new.ts', isExistingDirectory: false }, ['src/a']],
    [{ given: 'src/c/v.spec.js', isExistingDirectory: false }, []],
    [{ given: 'docs', isExistingDirectory: true }, []],
    [{ given: '.', isExistingDirectory: true }, modules],
    [{ given: 'package.json', isExistingDirectory: false }, ['.']],
    [{ given: 'src/d/../a/x.ts', isExistingDirectory: false }, ['src/a']], // R-T-023-1 change 3: segments folded
    [{ given: 'src/a/b/..', isExistingDirectory: true }, ['src/a', 'src/a/b']],
    [{ given: '../outside/x.ts', isExistingDirectory: false }, []], // leaves the root
    [{ given: 'src/../../x.ts', isExistingDirectory: false }, []],
    [{ given: '/abs/src/a/x.ts', isExistingDirectory: false }, []],
  ])('%o names %o', (path, expected) => {
    expect(modulesNamedBy(path, modules)).toEqual(expected);
  });
  it('an incoming non-literal import outside the touched modules is shown with the incompleteness line; its package names are not', () => {
    const f = facts({ 'a/use.ts': [null, 'node:path'], 'b/x.ts': ['node:fs'] });
    const r = renderAround(f, [{ given: 'b/x.ts', isExistingDirectory: false }]);
    expect(r.touched).toEqual(['b']);
    expect(r.text).toContain('\nb\n  used by: none\n');
    expect(r.text).toMatch(/\nIncomplete: 1 import or file/);
    expect(r.text).toContain('  a/use.ts:1: the specifier is not a single string literal\n');
    expect(r.text).toContain('  non-relative names: node:fs\n');
    expect(r.text).not.toContain('node:path');
  });
  it('no path given, and no path naming a module, are said', () => {
    const f = facts({ 'a/m.ts': [] });
    expect(renderAround(f, []).text).toBe(`depgraph --around — facts: no path was given. ${SCOPE}\n`);
    const none = renderAround(f, [{ given: 'docs', isExistingDirectory: true }]);
    expect(none.touched).toEqual([]);
    expect(none.text).toContain('\ndocs: names no module\n');
    expect(renderAround(f, [{ given: 'src/tools/../core/x.ts', isExistingDirectory: false }]).text).toContain('\nPaths: src/tools/../core/x.ts\n'); // shown as given
  });
  it('R-T-023-1 change 6: the early returns keep what applies — no path given whatever the facts; an empty source list names every path; an unknown list judges none', () => {
    const unknown: SourceFacts = { kind: 'unknown', reason: 'git rev-parse --show-toplevel failed: fatal: not a git repository' };
    expect(renderAround(unknown, [])).toMatchObject({ kind: 'no-path', text: `depgraph --around — facts: no path was given. ${SCOPE}\n` });
    const u = renderAround(unknown, [{ given: 'docs/', isExistingDirectory: false }]);
    expect(u.kind).toBe('unknown');
    expect(u.text).toBe(`depgraph --around — facts: the file list is unknown (git rev-parse --show-toplevel failed: fatal: not a git repository); no path is matched to a module. ${SCOPE}\n\nPaths: docs/\n`);
    expect(u.text).not.toContain('names no module');
    const empty = renderAround(facts({}, { testFileCount: 1 }), [{ given: 'docs/', isExistingDirectory: true }]);
    expect(empty.kind).toBe('no-source');
    expect(empty.text.split('\n')[0]).toBe(`depgraph --around — facts: no TypeScript or JavaScript source file was found (1 test file not read). ${SCOPE}`);
    expect(empty.text).toContain('\ndocs/: names no module\n');
  });
});
