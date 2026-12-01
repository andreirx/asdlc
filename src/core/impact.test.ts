/**
 * T-025: the pure policy of the impact set on plain facts (LLR-041 … LLR-043; DDD-002 D-1, D-4, D-7). No repository.
 * The fixture is LLR-031's: modules `.`, `lib`, `src/a`, `src/a/b`, `src/d`, `types`; edges `lib → src/a`,
 * `src/d → src/a`, `src/a/b → src/a`, `top.js → lib`.
 */
import type { ImportFact, SourceFacts } from './depgraph.js';
import { changedKind, computeImpact, failureModesFileOf, readImpactFile, requirementIdsOf, textNamesPath, touchedModules, type ChangedFile, type FailureModesState, type ImpactInput, type TestFactsInput } from './impact.js';

type Read = Extract<SourceFacts, { kind: 'read' }>;
const toFacts = (files: Record<string, (string | null)[]>): Map<string, ImportFact[]> =>
  new Map(Object.entries(files).map(([f, specs]) => [f, specs.map((specifier, i) => ({ specifier, line: i + 1 }))]));

const SOURCES: Record<string, (string | null)[]> = {
  'src/a/x.ts': [], 'src/a/b/w.ts': ['../x'], 'lib/l.ts': ['../src/a/x'], 'lib/other.ts': [], 'src/d/y.ts': ['../a/x'], 'top.js': ['./lib/l'], 'types/t.d.ts': [],
};
const TESTS: Record<string, (string | null)[]> = { 'src/a/x.test.ts': ['./x'], 'src/d/y.test.ts': ['./y'], 'lib/l.test.ts': ['./other'] };
const TEST_TEXTS: Record<string, string> = { 'src/a/x.test.ts': "import './x';\n", 'src/d/y.test.ts': "// LLR-007\nimport './y';\n", 'lib/l.test.ts': "import './other';\n" };

function source(files: Record<string, (string | null)[]> = SOURCES, testFiles: readonly string[] = Object.keys(TESTS)): Read {
  return { kind: 'read', sourceFiles: Object.keys(files), testFileCount: testFiles.length, testFiles, imports: toFacts(files), unreadable: [], syntaxErrors: [] };
}
function tests(imports: Record<string, (string | null)[]> = TESTS, texts: Record<string, string> = TEST_TEXTS, more: Partial<TestFactsInput> = {}): TestFactsInput {
  return { imports: toFacts(imports), texts: new Map(Object.entries(texts)), unreadable: [], syntaxErrors: [], ...more };
}
const present = (path: string, exists = true): ChangedFile => ({ path, exists });
function input(over: Partial<ImpactInput> = {}): ImpactInput {
  return {
    task: 'T-9', candidate: 'aaa+bbb', baseline: 'the start commit S', notices: [],
    change: { kind: 'known', files: [present('src/a/x.ts')] },
    source: source(), tests: tests(), findings: [], failureModes: new Map(),
    hints: { kind: 'section', text: '# Lexical neighbors of the candidate (hints, not facts)\n\n  12  lib/z.ts  — shared_name\n' },
    ...over,
  };
}
const lines = (i: ImpactInput): string[] => (computeImpact(i).items ?? []).map((it) => `${it.id} ${it.line}`);
const ofKind = (i: ImpactInput, kind: string): string[] => (computeImpact(i).items ?? []).filter((it) => it.kind === kind).map((it) => it.line);

describe('LLR-041: the kinds of changed files and the touched modules', () => {
  it('a source file touches its directory\'s module; a test file and any other file touch none', () => {
    expect(['src/a/x.ts', 'src/a/x.test.ts', 'docs/notes.md', 'package.json'].map(changedKind)).toEqual(['source', 'test', 'other', 'other']);
    expect(touchedModules([present('src/d/y.ts'), present('src/a/x.test.ts'), present('src/a/x.ts'), present('docs/notes.md')])).toEqual(['src/a', 'src/d']);
  });
  it('a deleted source file and a new directory still touch their modules; a module not in the graph is said so', () => {
    const i = input({ change: { kind: 'known', files: [present('src/a/x.ts', false), present('src/e/x.ts')] } });
    const touched = ofKind(i, 'touched module');
    expect(touched[0]).toMatch(/^touched module src\/a: changed: src\/a\/x\.ts \(deleted\); direct dependents: lib, src\/a\/b, src\/d/);
    expect(touched[1]).toBe('touched module src/e: not in the graph (new, or every source file deleted); changed: src/e/x.ts; no dependent');
  });
  it('REQ-3: no change → "no change since", no fact item, exactly the hint item; with a finding naming the task → the finding, then the hint item', () => {
    const empty = input({ change: { kind: 'known', files: [] } });
    const r = computeImpact(empty);
    expect(r.text).toContain('No change since the start commit S.');
    expect(r.items?.map((x) => x.kind)).toEqual(['hints']);
    expect(r.text).toMatch(/^Items: 1$/m);
    const withFinding = computeImpact(input({ change: { kind: 'known', files: [] }, findings: [{ path: 'process/output/findings/F-002.md', text: 'Task: T-9\nStatus: open\n\n# About T-9\n' }] }));
    expect(withFinding.items?.map((x) => x.kind)).toEqual(['finding', 'hints']);
    expect(withFinding.text).toMatch(/^Items: 2$/m);
  });
  it('an unknown change or an unknown graph gives Items: unknown, the reason, and no item line', () => {
    const r = computeImpact(input({ change: { kind: 'unknown', reason: 'start commit zzz is not a commit in this repository' } }));
    expect(r.items).toBeUndefined();
    expect(r.text).toMatch(/^Items: unknown$/m);
    expect(r.text).toContain('The impact set is unknown: start commit zzz is not a commit in this repository.');
    expect(r.text).not.toMatch(/\*\*I-\d+\*\*/);
    const g = computeImpact(input({ source: { kind: 'unknown', reason: 'git ls-files failed: not a git repository' } }));
    expect(g.text).toContain('The impact set is unknown: the file list is unknown (git ls-files failed: not a git repository).');
  });
});

describe('LLR-042: the fact items', () => {
  it('kinds 1 and 2: the touched module with its dependents and reach; every module of the reach as a dependent item', () => {
    expect(ofKind(input(), 'touched module')).toEqual(['touched module src/a: changed: src/a/x.ts; direct dependents: lib, src/a/b, src/d; reach: ., lib, src/a/b, src/d']);
    expect(ofKind(input(), 'dependent module')).toEqual([
      'dependent module .: through other modules on src/a',
      'dependent module lib: depends directly on src/a',
      'dependent module src/a/b: depends directly on src/a',
      'dependent module src/d: depends directly on src/a',
    ]);
  });
  it('kind 3: a test linked directly, through a chain, or not at all; the requirement ids it names', () => {
    expect(ofKind(input(), 'test')).toEqual([
      'test src/a/x.test.ts: imports src/a/x.ts; requirements: none',
      'test src/d/y.test.ts: imports src/d/y.ts, which reaches src/a/x.ts; requirements: LLR-007',
    ]);
    const changedTest = input({ change: { kind: 'known', files: [present('src/a/x.ts'), present('lib/l.test.ts')] } });
    expect(ofKind(changedTest, 'test')).toContain('test lib/l.test.ts: changed; requirements: none');
  });
  it('B-T-025-1: two test files that differ only in their requirement comment list different ids', () => {
    const a = ofKind(input({ tests: tests(TESTS, { ...TEST_TEXTS, 'src/a/x.test.ts': "// LLR-007\nimport './x';\n" }) }), 'test')[0];
    const b = ofKind(input({ tests: tests(TESTS, { ...TEST_TEXTS, 'src/a/x.test.ts': "// LLR-008\nimport './x';\n" }) }), 'test')[0];
    expect(a).toMatch(/requirements: LLR-007$/);
    expect(b).toMatch(/requirements: LLR-008$/);
    expect(requirementIdsOf('LLR-12 LLR-3 LLR-3 XLLR-4 LLR-40x')).toEqual(['LLR-3', 'LLR-12']);
  });
  it('REQ-1: a test that imports a deleted changed file is linked, directly or through a chain; the importer is listed among the limits', () => {
    const files = { ...SOURCES }; delete files['src/a/x.ts'];
    const i = input({ source: source(files), change: { kind: 'known', files: [present('src/a/x.ts', false)] } });
    const t = ofKind(i, 'test');
    expect(t).toContain('test src/a/x.test.ts: imports src/a/x.ts (deleted); requirements: none');
    expect(t).toContain('test src/d/y.test.ts: imports src/d/y.ts, which reaches src/a/x.ts (deleted); requirements: LLR-007');
    expect(computeImpact(i).text).toContain("- src/d/y.ts:1: '../a/x' resolves to no source file");
  });
  it('REQ-1: an unreadable, an unparsable and an unresolved test are items with "link unknown"; the fact line names their ids', () => {
    const imports = { ...TESTS, 'src/c/u.test.ts': ['./missing'], 'src/c/p.test.ts': [] };
    const i = input({
      source: source(SOURCES, [...Object.keys(TESTS), 'src/c/u.test.ts', 'src/c/p.test.ts', 'src/c/r.test.ts']),
      tests: tests(imports, { ...TEST_TEXTS, 'src/c/u.test.ts': "import './missing';\n", 'src/c/p.test.ts': 'it(' }, { unreadable: [{ path: 'src/c/r.test.ts', reason: 'EACCES: permission denied' }], syntaxErrors: ['src/c/p.test.ts'] }),
    });
    const r = computeImpact(i);
    const t = ofKind(i, 'test');
    expect(t).toContain('test src/c/r.test.ts: its link to the change is unknown: could not be read (EACCES: permission denied); requirements: not read');
    expect(t).toContain('test src/c/p.test.ts: its link to the change is unknown: read with syntax errors; its imports may be incomplete; requirements: none');
    expect(t).toContain('test src/c/u.test.ts: its link to the change is unknown: ./missing at line 1 resolves to no source file; requirements: none');
    const ids = (r.items ?? []).filter((x) => /src\/c\//.test(x.line)).map((x) => x.id);
    expect(r.text).toContain(`Linked tests may be incomplete: 3 test files could not be read, parsed or resolved (${ids.join(', ')}).`);
  });
  it('REQ-1: a test linked definitely that also has an unresolved import keeps its link and adds the import in one line', () => {
    const i = input({ tests: tests({ ...TESTS, 'src/a/x.test.ts': ['./x', './missing'] }) });
    const it0 = (computeImpact(i).items ?? []).find((x) => x.line.startsWith('test src/a/x.test.ts'))!;
    expect(it0.line).toBe('test src/a/x.test.ts: imports src/a/x.ts; requirements: none');
    expect(it0.more).toEqual(['also: ./missing at line 2 resolves to no source file']);
  });
  it('REQ-1 counterexample: with no unreadable, unparsable or unresolved test there is no "Linked tests may be incomplete" line', () => {
    expect(computeImpact(input()).text).not.toContain('Linked tests may be incomplete');
  });
  it('kind 4: one item per failure-modes file that exists, naming its modules; an absent file is a fact line', () => {
    const fm = new Map<string, FailureModesState>([['process/input/failure-modes/src.md', { kind: 'present' }]]);
    const both = input({ change: { kind: 'known', files: [present('src/a/x.ts'), present('src/d/y.ts')] }, failureModes: fm });
    expect(ofKind(both, 'failure modes')).toEqual(['failure modes process/input/failure-modes/src.md (for src/a, src/d): read the modes this change bears on']);
    const lib = input({ change: { kind: 'known', files: [present('lib/z.ts')] }, failureModes: new Map([['process/input/failure-modes/lib.md', { kind: 'absent' }]]) });
    expect(ofKind(lib, 'failure modes')).toEqual([]);
    expect(computeImpact(lib).text).toContain('No failure-modes file for lib (process/input/failure-modes/lib.md not found).');
    expect([failureModesFileOf('src/core'), failureModesFileOf('lib'), failureModesFileOf('.')]).toEqual(['process/input/failure-modes/src.md', 'process/input/failure-modes/lib.md', undefined]);
  });
  it('kind 5: open findings that name the task or a changed path as a whole path; a damaged Status may be open', () => {
    const findings = [
      { path: 'process/output/findings/F-001.md', text: 'Task: T-3\nStatus: open\n\n# One\n\nSee `src/a/x.ts` line 3.\n' },
      { path: 'process/output/findings/F-002.md', text: 'Task: process\nStatus: open\n\n# Two\n\nT-9 needs it.\n' },
      { path: 'process/output/findings/F-003.md', text: 'Task: T-3\nStatus: closed by R-T-1-1\n\n# Three\n\nsrc/a/x.ts\n' },
      { path: 'process/output/findings/F-004.md', text: 'Task T-3\nStatus open\n\n# Four\n\nsrc/a/x.ts.\n' },
      { path: 'process/output/findings/F-005.md', text: 'Task: T-3\nStatus: open\n\n# Five\n\nsrc/a/x.tsx and src/a/x.ts/y\n' },
    ];
    expect(ofKind(input({ findings }), 'finding')).toEqual([
      'finding F-001 (process/output/findings/F-001.md): One — names src/a/x.ts',
      'finding F-002 (process/output/findings/F-002.md): Two — names T-9',
      'finding F-004 (process/output/findings/F-004.md): Four — names src/a/x.ts; Status could not be read',
    ]);
    expect([textNamesPath('see src/a/x.ts.', 'src/a/x.ts'), textNamesPath('src/a/x.tsx', 'src/a/x.ts'), textNamesPath('../src/a/x.ts', 'src/a/x.ts')]).toEqual([true, false, false]);
  });
  it('facts only: a file that only lexmap ranks appears in no fact item', () => {
    const r = computeImpact(input());
    const facts = r.text.slice(r.text.indexOf('## Facts'), r.text.indexOf('## Hints'));
    expect(facts).not.toContain('lib/z.ts');
  });
});

describe('LLR-043: ids, the file, the hints item', () => {
  const full = (): ImpactInput => input({
    findings: [{ path: 'process/output/findings/F-002.md', text: 'Task: T-9\nStatus: open\n\n# Two\n' }],
    failureModes: new Map([['process/input/failure-modes/src.md', { kind: 'present' }]]),
  });
  it('the ids run I-1 … I-N without a gap, in the kinds\' order, the hint item last under "## Hints"; Items counts the item lines', () => {
    const r = computeImpact(full());
    const read = readImpactFile(r.text);
    expect(read.candidate).toBe('aaa+bbb');
    expect(read.items).toBe(r.items?.length);
    expect(read.ids.map((x) => x.n)).toEqual(r.items?.map((_, i) => i + 1));
    expect(r.items?.map((x) => x.kind)).toEqual(['touched module', 'dependent module', 'dependent module', 'dependent module', 'dependent module', 'test', 'test', 'failure modes', 'finding', 'hints']);
    const hints = r.text.indexOf('## Hints (lexmap; not facts)');
    expect(r.text.indexOf(`**I-${r.items!.length}**`)).toBeGreaterThan(hints);
    expect(r.text.slice(0, hints)).not.toContain('Lexical neighbors');
    expect(r.text.slice(hints)).not.toMatch(/\*\*I-[1-9]\*\* — (touched|dependent|test|failure|finding)/);
  });
  it('the same facts give the same bytes', () => {
    expect(computeImpact(full()).text).toBe(computeImpact(full()).text);
  });
  it('lexmap unavailable: the fact items stand, "Unavailable: …", no hint item; Items counts the fact items', () => {
    const r = computeImpact(input({ hints: { kind: 'unavailable', reason: 'index failed' } }));
    expect(r.items?.some((x) => x.kind === 'hints')).toBe(false);
    expect(r.text).toContain('Unavailable: index failed');
    expect(readImpactFile(r.text).items).toBe(r.items?.length);
  });
  it('an unknown candidate is written as unknown, with the reason; the reader takes it as no readable Candidate', () => {
    const r = computeImpact(input({ candidate: undefined, candidateUnknownReason: 'the newest finished builder run recorded no Candidate' }));
    expect(r.text).toMatch(/^Candidate: unknown$/m);
    expect(r.text).toContain('The current candidate is unknown: the newest finished builder run recorded no Candidate.');
    expect(readImpactFile(r.text).candidate).toBeUndefined();
  });
});

describe('R-T-025-1, change 2: unreadable is never absent', () => {
  it('an unreadable finding, an unlisted findings folder and a changed file whose existence cannot be checked are listed under "Not read"; definite items stand', () => {
    const r = computeImpact(input({
      findings: [{ path: 'process/output/findings/F-001.md', text: 'Task: T-9\nStatus: open\n\n# One\n' }, { path: 'process/output/findings/F-002.md', unreadable: 'EACCES: permission denied' }],
      findingsUnlisted: 'EIO: i/o error',
      change: { kind: 'known', files: [present('src/a/x.ts'), { path: 'src/d/y.ts', exists: true, existsUnknown: 'EACCES: permission denied' }] },
    }));
    expect(r.text).toContain('Not read (the items they could give may be missing):');
    expect(r.text).toContain('- process/output/findings/: could not be listed (EIO: i/o error); a related finding may be missing');
    expect(r.text).toContain('- process/output/findings/F-002.md: could not be read (EACCES: permission denied); whether it is a related open finding cannot be told');
    expect(r.text).toContain('- src/d/y.ts: whether it still exists could not be checked (EACCES: permission denied); taken as present');
    expect((r.items ?? []).filter((x) => x.kind === 'finding').map((x) => x.line)).toEqual(['finding F-001 (process/output/findings/F-001.md): One — names T-9']);
    expect(ofKind(input(), 'finding')).toEqual([]);
    expect(computeImpact(input()).text).not.toContain('Not read');
  });
  it('a related finding whose Status reads unknown may be open: an item with "Status could not be read"', () => {
    const f = [{ path: 'process/output/findings/F-007.md', text: 'Task: T-9\nStatus: unknown\n\n# Seven\n' }];
    expect(ofKind(input({ findings: f }), 'finding')).toEqual(['finding F-007 (process/output/findings/F-007.md): Seven — names T-9; Status could not be read']);
  });
  it('an unreadable failure-modes file is an item with its reason, not "no failure-modes file"', () => {
    const i = input({ failureModes: new Map([['process/input/failure-modes/src.md', { kind: 'unreadable', reason: 'EACCES: permission denied' }]]) });
    expect(ofKind(i, 'failure modes')).toEqual(['failure modes process/input/failure-modes/src.md (for src/a): could not be read (EACCES: permission denied); read the modes this change bears on']);
    expect(computeImpact(i).text).not.toContain('No failure-modes file for src/a');
  });
});

