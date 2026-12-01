/**
 * T-024: the pure policy of `level` on plain facts (LLR-036 … LLR-039 and their corrections; DDD-003). No repository.
 */
import type { ImportFact, SourceFacts } from './depgraph.js';
import { compareLevel, irreversibleItems, NAMES_NO_MODULE_NOW, overlap, proposalWord, proposeLevel, readSeverity, renderLevel, scopePathNames, failureModesFilesToRead, type DecisionText, type FileRead, type LevelInput, type Proposal } from './level.js';
import { linesOutsideFences } from './record.js';
import { buildGraph } from './depgraph.js';

type Read = Extract<SourceFacts, { kind: 'read' }>;
function facts(files: Record<string, (string | null)[]>, extra: Partial<Read> = {}): Read {
  const imports = new Map<string, ImportFact[]>(Object.entries(files).map(([f, specs]) => [f, specs.map((specifier, i) => ({ specifier, line: i + 1 }))]));
  return { kind: 'read', sourceFiles: Object.keys(files), testFileCount: 0, testFiles: [], imports, unreadable: [], syntaxErrors: [], ...extra };
}

/**
 * The fixture of LLR-031 with LLR-035's edges (lib → src/a, src/d → src/a, src/a/b → src/a, top.js → lib) and, inside
 * src/d, src/d/y.ts importing ./z.js (LLR-038's oracle). src/critical and src2 serve LLR-038 round 4.
 */
const LLR031 = {
  'src/a/x.ts': [], 'src/a/y.mjs': [], 'src/a/b/z.ts': ['../x.js'],
  'lib/u.cjs': ['../src/a/x.js'], 'top.js': ['./lib/u.cjs'], 'types/t.d.ts': [],
  'src/d/y.ts': ['./z.js', '../a/x.js'], 'src/d/z.ts': [],
} as Record<string, (string | null)[]>;
const WITH_CRITICAL = { ...LLR031, 'src/critical/x.ts': [], 'src/critical/y.ts': [], 'src2/a.ts': [] } as Record<string, (string | null)[]>;
const DIRS = new Set(['src', 'src/a', 'src/a/b', 'src/d', 'lib', 'types', 'docs', 'docs/release', 'src/critical', 'src2', 'new1']);

function input(scope: string[] | undefined, opts: { source?: SourceFacts; levels?: string | FileRead; fm?: Record<string, string | FileRead> } = {}): LevelInput {
  const levelsFile: FileRead = opts.levels === undefined ? { kind: 'absent' } : typeof opts.levels === 'string' ? { kind: 'text', text: opts.levels } : opts.levels;
  const failureModes = new Map<string, FileRead>(Object.entries(opts.fm ?? {}).map(([k, v]) => [k, typeof v === 'string' ? { kind: 'text', text: v } : v]));
  return { scope: scope?.map((given) => ({ given, isExistingDirectory: DIRS.has(given.replace(/\/$/, '')) })), source: opts.source ?? facts(LLR031), levelsFile, failureModes };
}
const lvl = (p: Proposal): string => proposalWord(p);
const why = (p: Proposal): string => p.reasons.map((r) => r.text).join('\n');
const FM = 'process/input/failure-modes/src.md';

describe('LLR-036: the change level judges', () => {
  const g = buildGraph(facts(LLR031));
  const names = (given: string, isExistingDirectory = DIRS.has(given.replace(/\/$/, ''))) => scopePathNames({ given, isExistingDirectory }, g.modules, Object.keys(LLR031));
  it('a source file names its module; a file not written yet too', () => {
    expect(names('src/a/x.ts')).toMatchObject({ modules: ['src/a'], touchedFiles: ['src/a/x.ts'] });
    expect(names('src/a/new.ts')).toMatchObject({ modules: ['src/a'], newModules: [] });
  });
  it('a test file, a document, a manifest name no module, each with its reason', () => {
    expect(names('src/a/x.test.ts').none).toBe('a test file');
    expect(names('src/a/README.md').none).toBe('not a source file');
    expect(names('package.json').none).toBe('not a source file');
  });
  it('a directory names the modules at or below it and touches every source file under it', () => {
    expect(names('src/a/')).toMatchObject({ modules: ['src/a', 'src/a/b'], touchedFiles: ['src/a/b/z.ts', 'src/a/x.ts', 'src/a/y.mjs'] });
    expect(names('docs/').none).toBe(NAMES_NO_MODULE_NOW);
  });
  it('a path that leaves the root, or an absolute path, names no module', () => {
    expect(names('../x.ts').none).toMatch(/leaves the repository/);
    expect(names('/abs/x.ts').none).toMatch(/absolute/);
  });
  it('round 2: a file in a directory that is not a module names a new module', () => {
    expect(names('new1/a.ts', false)).toMatchObject({ modules: [], newModules: ['new1'] });
    expect(lvl(proposeLevel(input(['new1/a.ts', 'new2/b.ts'])))).toBe('B');
    expect(why(proposeLevel(input(['new1/a.ts', 'new2/b.ts'])))).toContain('new1, new2');
    const one = proposeLevel(input(['new1/a.ts']));
    expect(lvl(one)).toBe('D');
    expect(one.facts.join('\n')).toContain('new1 (new: no source file there yet)');
    expect(proposeLevel(input(['new1/a.test.ts', 'new1/notes.md'])).facts.join('\n')).toMatch(/new1\/a\.test\.ts: a test file[\s\S]*new1\/notes\.md: not a source file/);
  });
  it('round 2: once new1/a.ts is written and imported, new1/ names an existing module with a dependent', () => {
    const p = proposeLevel(input(['new1/'], { source: facts({ ...LLR031, 'new1/a.ts': [], 'src/d/y.ts': ['./z.js', '../../new1/a.js'] }) }));
    expect(lvl(p)).toBe('B');
    expect(why(p)).toContain('new1 is used by src/d');
  });
  it('no Files: the proposal is unknown, "task.md names no Files"', () => {
    const p = proposeLevel(input(undefined));
    expect(p).toMatchObject({ kind: 'unknown', reason: 'task.md names no Files' });
  });
});

describe('LLR-037: severity, with the sections of DEC-020', () => {
  const sev = (t: string) => readSeverity(t);
  it('every section with a readable line: exact', () => {
    expect(sev('## Stale level\nSeverity: C\n## Wrong value\n- **Severity:** B — seen late\n')).toMatchObject({ kind: 'exact', level: 'B' });
    expect(sev('## X\nseverity: a\n')).toMatchObject({ kind: 'exact', level: 'A' });
  });
  it('an unreadable value alone: unknown, naming the section and the line', () => {
    const s = sev('## X\nSeverity: high\n');
    expect(s.kind).toBe('unknown');
    expect(s.kind === 'unknown' && s.reason).toMatch(/"## X" \(line 1\): line 2/);
  });
  it('a readable section beside an unreadable one, a section with none, a nested heading with none: at least', () => {
    const a = sev('## X\nSeverity: C\n## Y\nSeverity: high\n');
    expect(a).toMatchObject({ kind: 'at-least', level: 'C' });
    expect(a.kind === 'at-least' && a.why.join()).toContain('"## Y"');
    const b = sev('## X\nSeverity: D\n## Y\nThe mode is described here.\n');
    expect(b).toMatchObject({ kind: 'at-least', level: 'D' });
    expect(b.kind === 'at-least' && b.why.join()).toContain('"## Y" (line 3): no Severity line');
    const c = sev('## X\nSeverity: B\n### Detection\nA test.\n');
    expect(c).toMatchObject({ kind: 'at-least', level: 'B' });
    expect(c.kind === 'at-least' && c.why.join()).toContain('### Detection');
  });
  it('no heading at all: at least, with the reason of DEC-020', () => {
    const s = sev('Severity: C\n');
    expect(s).toMatchObject({ kind: 'at-least', level: 'C' });
    expect(s.kind === 'at-least' && s.why).toContain('the file has no failure-mode heading (DEC-020)');
  });
  it('prose that mentions severity is not a severity line; a fenced line is not read', () => {
    const s = sev('## X\nThe severity is B.\n');
    expect(s.kind).toBe('unknown');
    expect(s.kind === 'unknown' && s.reason).toContain('no Severity line');
    expect(sev('## X\nSeverity: D\n```\nSeverity: A\n```\n')).toMatchObject({ kind: 'exact', level: 'D' });
  });
  it('a line before the first heading is outside any failure mode; two lines in one section: the worst, named', () => {
    const s = sev('# Title\nSeverity: A\n## X\nSeverity: D\n');
    expect(s).toMatchObject({ kind: 'exact', level: 'D' });
    expect(s.notes.join()).toContain('line 2: a Severity line outside any failure mode, not counted');
    const t = sev('## X\nSeverity: D\nSeverity: B\n');
    expect(t).toMatchObject({ kind: 'exact', level: 'B' });
    expect(t.notes.join()).toContain('more than one Severity line');
  });
  it('the file of a module is its first segment; the root module has none', () => {
    expect(failureModesFilesToRead([{ given: 'src/a/x.ts', isExistingDirectory: false }, { given: 'lib/', isExistingDirectory: true }, { given: 'top.js', isExistingDirectory: false }], facts(LLR031)))
      .toEqual(['process/input/failure-modes/lib.md', 'process/input/failure-modes/src.md']);
  });
  it('a fixture with src.md holding ## M1 Severity D and ## M2 Severity B: the modules under src/ read B, exact', () => {
    const p = proposeLevel(input(['src/a/x.ts'], { fm: { [FM]: '## M1\nSeverity: D\n## M2\nSeverity: B\n' } }));
    expect(lvl(p)).toBe('B');
    expect(p.facts.join('\n')).toContain(`${FM}: severity B, every failure mode read`);
  });
});

describe('LLR-038: the proposal', () => {
  it('the reach rules', () => {
    expect(lvl(proposeLevel(input(['src/a/x.ts'])))).toBe('B');
    expect(why(proposeLevel(input(['src/a/x.ts'])))).toContain('src/a is used by lib, src/a/b, src/d');
    const c = proposeLevel(input(['src/d/z.ts']));
    expect(lvl(c)).toBe('C');
    expect(why(c)).toContain('src/d/y.ts imports src/d/z.ts');
    expect(lvl(proposeLevel(input(['src/d/y.ts'])))).toBe('D');
    expect(why(proposeLevel(input(['src/d/y.ts'])))).toContain('levels.md rule 5 (D)');
    expect(lvl(proposeLevel(input(['src/d/y.ts', 'types/t.d.ts'])))).toBe('B');
  });
  it('paths that name no module: D', () => {
    expect(lvl(proposeLevel(input(['docs/'])))).toBe('D');
    expect(proposeLevel(input(['docs/'])).facts.join()).toContain(`docs/: ${NAMES_NO_MODULE_NOW}`);
    expect(lvl(proposeLevel(input(['src/a/x.test.ts'])))).toBe('D');
  });
  it('rule 1 under an irreversible item: A', () => {
    const p = proposeLevel(input(['src/d/y.ts'], { levels: 'irreversible:\n  - src/d\n' }));
    expect(lvl(p)).toBe('A');
    expect(why(p)).toContain('levels.md rule 1 (A): src/d/y.ts and the irreversible: item src/d: the scope is under the item');
  });
  it('severity read from a section replaces reach; one without a heading or unreadable makes a lower bound', () => {
    expect(lvl(proposeLevel(input(['src/a/x.ts'], { fm: { [FM]: '## M\nSeverity: C\n' } })))).toBe('C');
    const noHeading = proposeLevel(input(['src/a/x.ts'], { fm: { [FM]: 'Severity: C\n' } }));
    expect(lvl(noHeading)).toBe('at least C');
    expect(noHeading.kind === 'level' && noHeading.lowerBound?.couldGive).toBe('A');
    expect(noHeading.unknownSeverityFiles).toEqual([FM]);
    const high = proposeLevel(input(['src/a/x.ts'], { fm: { [FM]: '## M\nSeverity: high\n' } }));
    expect(lvl(high)).toBe('at least B');
    expect(high.unknown.join()).toMatch(/severity unknown[\s\S]*could give A/);
  });
  it('an unresolved import anywhere makes D a lower bound that could give B', () => {
    const p = proposeLevel(input(['src/d/y.ts'], { source: facts({ ...LLR031, 'lib/v.ts': ['./gone.js'] }) }));
    expect(lvl(p)).toBe('at least D');
    expect(p.kind === 'level' && p.lowerBound?.couldGive).toBe('B');
  });
  it('no graph: unknown; with rule 1 matching, A with the unknown graph named', () => {
    const unknownGraph: SourceFacts = { kind: 'unknown', reason: 'not a git repository' };
    expect(proposeLevel(input(['src/d/y.ts'], { source: unknownGraph }))).toMatchObject({ kind: 'unknown' });
    const a = proposeLevel(input(['src/d/y.ts'], { source: unknownGraph, levels: 'irreversible:\n- src/d/\n' }));
    expect(lvl(a)).toBe('A');
    expect(a.unknown.join()).toContain('the file list is unknown (not a git repository)');
  });
  it('round 4: rule 1 matches either way, by components; a placeholder is not a path', () => {
    const src = facts(WITH_CRITICAL);
    const r1 = (files: string[], item: string) => proposeLevel(input(files, { source: src, levels: `irreversible:\n  - ${item}\n` }));
    expect(why(r1(['src/'], 'src/critical/'))).toContain('the scope contains the item');
    expect(why(r1(['src/critical/x.ts'], 'src/critical/'))).toContain('the scope is under the item');
    expect(why(r1(['src/critical/'], 'src/critical/'))).toContain('the scope is the item');
    expect(r1(['src2/'], 'src/critical/').reasons.some((r) => r.source === 'rule 1')).toBe(false);
    expect(r1(['src/'], 'src2/').reasons.some((r) => r.source === 'rule 1')).toBe(false);
    expect(lvl(r1(['src/'], 'src/critical/x.ts'))).toBe('A');
    expect(lvl(r1(['src/critical/x.ts'], 'src/critical/x.ts'))).toBe('A');
    expect(r1(['src/critical/y.ts'], 'src/critical/x.ts').reasons.some((r) => r.source === 'rule 1')).toBe(false);
    expect(lvl(r1(['docs/'], 'docs/release/'))).toBe('A');
    expect(lvl(r1(['src/critical'], 'src/critical/new.ts'))).toBe('A');
    const dot = r1(['.'], '(paths)');
    expect(dot.reasons.some((r) => r.source === 'rule 1')).toBe(false);
    expect(dot.facts.join()).toContain('(paths): not read as a path (placeholder)');
    expect(lvl(r1(['.'], 'src/critical/'))).toBe('A');
  });
  it('the irreversible list and the overlap rule, alone', () => {
    expect(irreversibleItems('# L\n\nirreversible:\n  - (paths)\n  - `deploy/`\n\nParameters\n')).toEqual({ found: true, items: ['deploy/'], placeholders: ['(paths)'] });
    expect(irreversibleItems('```\nirreversible:\n- x\n```\n').found).toBe(false);
    expect([overlap('src/', 'src2/'), overlap('src2/', 'src/'), overlap('./src/./a', 'src/a/'), overlap('/src', 'src')]).toEqual([undefined, undefined, 'equal', undefined]);
  });
});

describe('LLR-039: the comparison and the text', () => {
  const dec = (path: string, text: string): DecisionText => ({ path, text });
  const B = proposeLevel(input(['src/a/x.ts']));
  it('lower, lowered, not lowered by another task, a possible member, a raise', () => {
    expect(compareLevel(B, 'C', [], 'T-9')).toEqual({ kind: 'lower' });
    expect(compareLevel(B, 'C', [dec('process/input/decisions/DEC-001.md', 'Rules: gate T-9 merge approved, level T-9 = C\n')], 'T-9')).toEqual({ kind: 'lowered', decision: 'process/input/decisions/DEC-001.md', rule: 'level T-9 = C' });
    expect(compareLevel(B, 'C', [dec('d/DEC-002.md', 'Rules: level T-90 = C\n')], 'T-9')).toEqual({ kind: 'lower' });
    const possible = compareLevel(B, 'C', [dec('d/DEC-003.md', 'The owner lowers T-9 to C.\n')], 'T-9');
    expect(possible).toMatchObject({ kind: 'unknown', possible: ['d/DEC-003.md'] });
    expect(compareLevel(B, 'A', [], 'T-9')).toEqual({ kind: 'at-least' });
  });
  it('an unreadable Level: unknown; a lower bound judged against what it could give', () => {
    expect(compareLevel(B, undefined, [], 'T-9').kind).toBe('unknown');
    const atLeastD = proposeLevel(input(['src/d/y.ts'], { source: facts({ ...LLR031, 'lib/v.ts': ['./gone.js'] }) }));
    expect(compareLevel(atLeastD, 'D', [], 'T-9').kind).toBe('unknown');
    expect(compareLevel(atLeastD, 'B', [], 'T-9').kind).toBe('at-least');
  });
  it('round 4: rule 1 through the comparison', () => {
    const a = proposeLevel(input(['src/'], { source: facts(WITH_CRITICAL), levels: 'irreversible:\n  - src/critical/\n' }));
    expect(lvl(a)).toBe('A');
    expect(compareLevel(a, 'B', [], 'T-9')).toEqual({ kind: 'lower' });
    expect(compareLevel(a, 'B', [dec('d/DEC-004.md', 'Rules: level T-9 = B\n')], 'T-9').kind).toBe('lowered');
  });
  it('the text: opening line, the sections in order, Unknown only when there is something', () => {
    const t = renderLevel('T-9', B, 'C', compareLevel(B, 'C', [], 'T-9'));
    expect(t.split('\n')[0]).toBe('level — T-9: proposal B; recorded C.');
    const order = ['Reasons', 'Facts read', 'Not judged by the tool', 'Recorded'].map((h) => t.split('\n').indexOf(h));
    expect(order).toEqual([...order].sort((x, y) => x - y));
    expect(t).not.toContain('\nUnknown\n');
    expect(t).toContain('the recorded level is lower than the proposal, and no decision lowers it');
    expect(t).toContain('levels.md rule 2 (A)');
    const u = proposeLevel(input(['src/a/x.ts'], { fm: { [FM]: 'Severity: C\n' } }));
    expect(renderLevel('T-9', u, 'C', compareLevel(u, 'C', [], 'T-9'))).toContain('\nUnknown\n');
    expect(renderLevel('T-9', B, 'C', compareLevel(B, 'C', [], 'T-9'))).toBe(t);
  });
});

describe('DDD-003 D-5: one fence reader keeps line numbers', () => {
  it('lines outside fences, with their numbers', () => {
    expect(linesOutsideFences('a\n```\nb\n```\nc\n~~~~\nd\n')).toEqual([{ line: 1, text: 'a' }, { line: 5, text: 'c' }]);
  });
});
