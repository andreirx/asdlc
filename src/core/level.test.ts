/**
 * T-024: the pure policy of `level` on plain facts (LLR-036 … LLR-039 and their corrections; DDD-003). No repository.
 */
import type { ImportFact, SourceFacts } from './depgraph.js';
import { compareLevel, irreversibleItems, NAMES_NO_MODULE_NOW, NO_FILES, overlap, proposalWord, proposeLevel, readSeverity, renderLevel, scopePathNames, failureModesFilesToRead, type DecisionsRead, type DecisionText, type FileRead, type LevelInput, type Proposal } from './level.js';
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

function input(scope: string[] | undefined, opts: { source?: SourceFacts; levels?: string | FileRead; fm?: Record<string, string | FileRead>; kindUnknown?: Record<string, string> } = {}): LevelInput {
  const levelsFile: FileRead = opts.levels === undefined ? { kind: 'absent' } : typeof opts.levels === 'string' ? { kind: 'text', text: opts.levels } : opts.levels;
  const failureModes = new Map<string, FileRead>(Object.entries(opts.fm ?? {}).map(([k, v]) => [k, typeof v === 'string' ? { kind: 'text', text: v } : v]));
  const paths = scope?.map((given) => ({ given, isExistingDirectory: !opts.kindUnknown?.[given] && DIRS.has(given.replace(/\/$/, '')), ...(opts.kindUnknown?.[given] ? { kindUnknown: opts.kindUnknown[given]! } : {}) }));
  return { scope: paths ?? { unknown: NO_FILES }, source: opts.source ?? facts(LLR031), levelsFile, failureModes, decisions: { texts: [], unreadable: [] } };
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
    expect(p).toMatchObject({ kind: 'unknown', reason: NO_FILES });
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
  const ds = (...texts: DecisionText[]): DecisionsRead => ({ texts, unreadable: [] });
  const B = proposeLevel(input(['src/a/x.ts']));
  it('lower, lowered, not lowered by another task, a possible member, a raise', () => {
    expect(compareLevel(B, 'C', ds(), 'T-9')).toMatchObject({ kind: 'lower' });
    expect(compareLevel(B, 'C', ds(dec('process/input/decisions/DEC-001.md', 'Rules: gate T-9 merge approved, level T-9 = C\n')), 'T-9')).toMatchObject({ kind: 'lowered', decision: 'process/input/decisions/DEC-001.md', rule: 'level T-9 = C' });
    expect(compareLevel(B, 'C', ds(dec('d/DEC-002.md', 'Rules: level T-90 = C\n')), 'T-9')).toMatchObject({ kind: 'lower' });
    const possible = compareLevel(B, 'C', ds(dec('d/DEC-003.md', 'The owner lowers T-9 to C.\n')), 'T-9');
    expect(possible).toMatchObject({ kind: 'unknown', possible: [{ path: 'd/DEC-003.md' }] });
    expect(compareLevel(B, 'A', ds(), 'T-9')).toMatchObject({ kind: 'at-least' });
  });
  it('an unreadable Level: unknown; a lower bound judged against what it could give', () => {
    expect(compareLevel(B, undefined, ds(), 'T-9').kind).toBe('unknown');
    const atLeastD = proposeLevel(input(['src/d/y.ts'], { source: facts({ ...LLR031, 'lib/v.ts': ['./gone.js'] }) }));
    expect(compareLevel(atLeastD, 'D', ds(), 'T-9').kind).toBe('unknown');
    expect(compareLevel(atLeastD, 'B', ds(), 'T-9').kind).toBe('at-least');
  });
  it('round 4: rule 1 through the comparison', () => {
    const a = proposeLevel(input(['src/'], { source: facts(WITH_CRITICAL), levels: 'irreversible:\n  - src/critical/\n' }));
    expect(lvl(a)).toBe('A');
    expect(compareLevel(a, 'B', ds(), 'T-9')).toMatchObject({ kind: 'lower' });
    expect(compareLevel(a, 'B', ds(dec('d/DEC-004.md', 'Rules: level T-9 = B\n')), 'T-9').kind).toBe('lowered');
  });
  it('the text: opening line, the sections in order, Unknown only when there is something', () => {
    const t = renderLevel('T-9', B, 'C', compareLevel(B, 'C', ds(), 'T-9'));
    expect(t.split('\n')[0]).toBe('level — T-9: proposal B; recorded C.');
    const order = ['Reasons', 'Facts read', 'Not judged by the tool', 'Recorded'].map((h) => t.split('\n').indexOf(h));
    expect(order).toEqual([...order].sort((x, y) => x - y));
    expect(t).not.toContain('\nUnknown\n');
    expect(t).toContain('the recorded level is lower than the proposal, and no decision lowers it');
    expect(t).toContain('levels.md rule 2 (A)');
    const u = proposeLevel(input(['src/a/x.ts'], { fm: { [FM]: 'Severity: C\n' } }));
    expect(renderLevel('T-9', u, 'C', compareLevel(u, 'C', ds(), 'T-9'))).toContain('\nUnknown\n');
    expect(renderLevel('T-9', B, 'C', compareLevel(B, 'C', ds(), 'T-9'))).toBe(t);
  });
});

describe('DDD-003 D-5: one fence reader keeps line numbers', () => {
  it('lines outside fences, with their numbers', () => {
    expect(linesOutsideFences('a\n```\nb\n```\nc\n~~~~\nd\n')).toEqual([{ line: 1, text: 'a' }, { line: 5, text: 'c' }]);
  });
});

describe('R-T-024-1: corrections', () => {
  const dec = (path: string, text: string): DecisionText => ({ path, text });
  const ds = (texts: DecisionText[], extra: Partial<DecisionsRead> = {}): DecisionsRead => ({ texts, unreadable: [], ...extra });
  const crlf = (t: string): string => t.replace(/\n/g, '\r\n');

  it('change 1: LF and CRLF read the same: severity, its line numbers, the fenced example, the irreversible list', () => {
    const t = '# src\n\n## Stale\nSeverity: C\n## Missing\nSeverity: A\n```\nSeverity: D\n```\n';
    expect(readSeverity(crlf(t))).toEqual(readSeverity(t));
    expect(readSeverity(crlf(t))).toMatchObject({ kind: 'exact', level: 'A', sections: [{ heading: '## Stale', line: 3, severities: [{ level: 'C', line: 4 }] }, { heading: '## Missing', line: 5 }] });
    const levels = '# Levels\n\nirreversible:\n  - src/critical/\n\nParameters\n';
    expect(irreversibleItems(crlf(levels))).toEqual(irreversibleItems(levels));
    const p = (text: string) => proposeLevel(input(['src/'], { source: facts(WITH_CRITICAL), levels: text }));
    expect(lvl(p(crlf(levels)))).toBe('A');
    expect(p(crlf(levels)).reasons).toEqual(p(levels).reasons);
  });

  it('change 2 (decision of task.md): an unreadable levels.md is an unread item that could give A; it settles nothing below A', () => {
    const p = proposeLevel(input(['src/a/x.ts'], { levels: { kind: 'unreadable', reason: 'EACCES: permission denied' } }));
    expect(lvl(p)).toBe('at least B');
    expect(p.kind === 'level' && p.lowerBound?.couldGive).toBe('A');
    expect(p.unknown.join()).toContain('process/input/levels.md could not be read (EACCES: permission denied)');
    expect(compareLevel(p, 'B', ds([]), 'T-9').kind).toBe('unknown');
    expect(compareLevel(p, 'A', ds([]), 'T-9').kind).toBe('at-least');
    expect(compareLevel(p, 'C', ds([]), 'T-9').kind).toBe('lower'); // below the proven B: settled by the readable facts
    const absent = proposeLevel(input(['src/a/x.ts'], { levels: { kind: 'absent' } }));
    expect(lvl(absent)).toBe('B'); // confirmed absence: rule 1 gives nothing
  });

  it('change 2: a path whose kind could not be read is settled by the graph where it can be, otherwise named as unread', () => {
    const dir = proposeLevel(input(['src'], { kindUnknown: { src: 'EACCES' } }));
    expect(lvl(dir)).toBe('B');
    expect(dir.facts.join()).toContain('the graph lists source files under it');
    const file = proposeLevel(input(['src/d/y.ts'], { kindUnknown: { 'src/d/y.ts': 'EACCES' } }));
    expect(lvl(file)).toBe('D');
    expect(file.facts.join()).toContain('the graph lists it as a source file');
    const none = proposeLevel(input(['zzz'], { kindUnknown: { zzz: 'EACCES' } }));
    expect(lvl(none)).toBe('at least D');
    expect(none.kind === 'level' && none.lowerBound?.couldGive).toBe('A');
    expect(none.unknown.join()).toContain('zzz: its kind could not be read (EACCES)');
  });

  it('change 2: a decision not read, or a folder not listed, is not proof that no decision lowers the level', () => {
    const B = proposeLevel(input(['src/a/x.ts']));
    const unread = compareLevel(B, 'C', ds([], { unreadable: [{ path: 'process/input/decisions/DEC-019.md', reason: 'EACCES' }] }), 'T-9');
    expect(unread.kind).toBe('unknown');
    expect(unread.kind === 'unknown' && unread.reason).toContain('process/input/decisions/DEC-019.md could not be read (EACCES)');
    expect(compareLevel(B, 'C', ds([], { unlisted: 'EACCES' }), 'T-9')).toMatchObject({ kind: 'unknown', possible: [{ path: 'process/input/decisions', why: 'could not be listed (EACCES)' }] });
    const settled = compareLevel(B, 'C', ds([dec('d/DEC-001.md', 'Rules: level T-9 = C\n')], { unreadable: [{ path: 'd/DEC-002.md', reason: 'EACCES' }] }), 'T-9');
    expect(settled).toMatchObject({ kind: 'lowered', possible: [{ path: 'd/DEC-002.md' }] });
  });

  it('change 3: a rule naming the task with an unreadable level is a possible member; every possible member is listed whatever the verdict', () => {
    const B = proposeLevel(input(['src/a/x.ts']));
    const damaged = compareLevel(B, 'C', ds([dec('d/DEC-005.md', 'Rules: level T-9 = Z\n')]), 'T-9');
    expect(damaged).toMatchObject({ kind: 'unknown', possible: [{ path: 'd/DEC-005.md', why: expect.stringContaining('"level T-9 = Z"') }] });
    const beside = compareLevel(B, 'C', ds([dec('d/DEC-005.md', 'Rules: level T-9 = Z\n'), dec('d/DEC-006.md', 'Rules: level T-9 = C\n')]), 'T-9');
    expect(beside).toMatchObject({ kind: 'lowered', decision: 'd/DEC-006.md', possible: [{ path: 'd/DEC-005.md' }] });
    expect(compareLevel(B, 'C', ds([dec('d/DEC-007.md', 'Rules: level T-90 = Z\n')]), 'T-9')).toMatchObject({ kind: 'lower', possible: [] });
    const D = proposeLevel(input(['src/d/y.ts']));
    const prose = compareLevel(D, 'D', ds([dec('d/DEC-008.md', 'The owner keeps T-9 at D.\n')]), 'T-9');
    expect(prose).toMatchObject({ kind: 'at-least', possible: [{ path: 'd/DEC-008.md', why: 'names T-9 and gives no readable Rules' }] });
    expect(renderLevel('T-9', D, 'D', prose)).toContain('\nUnknown\n  d/DEC-008.md: names T-9 and gives no readable Rules (→ bookkeeper)');
  });

  it('change 4: the output names each section with its lines, and each unresolved import with its file and line', () => {
    const sev = proposeLevel(input(['src/a/x.ts'], { fm: { [FM]: '## Stale\nSeverity: C\n## Missing\nSeverity: B\n' } }));
    expect(lvl(sev)).toBe('B');
    expect(sev.facts).toEqual(expect.arrayContaining([`${FM}: "## Stale" (line 1): Severity C (line 2)`, `${FM}: "## Missing" (line 3): Severity B (line 4)`]));
    const imports = new Map<string, readonly ImportFact[]>([...facts(LLR031).imports, ['demo/src.ts', [{ specifier: './gone.js', line: 7 }, { specifier: null, line: 13 }]]]);
    const p = proposeLevel(input(['src/d/y.ts'], { source: { ...facts(LLR031), sourceFiles: [...Object.keys(LLR031), 'demo/src.ts'], imports } }));
    expect(lvl(p)).toBe('at least D');
    const text = renderLevel('T-9', p, 'D', compareLevel(p, 'D', ds([]), 'T-9'));
    expect(text).toContain("demo/src.ts:7: './gone.js' resolves to no source file");
    expect(text).toContain('demo/src.ts:13: the specifier is not a single string literal');
    expect(text).toMatch(/Recorded\n  unknown: .*demo\/src\.ts:7.*demo\/src\.ts:13/);
  });
});

describe('R-T-024-2: corrections', () => {
  const dec = (path: string, text: string): DecisionText => ({ path, text });
  const ds = (...texts: DecisionText[]): DecisionsRead => ({ texts, unreadable: [] });
  const B = () => proposeLevel(input(['src/a/x.ts']));

  it('change 1: the grammar that grants a lowering stays exact; a decision that names the task but grants nothing readable is possible', () => {
    const cases: [string, string, string][] = [
      ['Rules: level T-9: C\n', 'unknown', 'level T-9: C'],
      ['Rules: unknown\n\nThe owner lowers T-9 to C.\n', 'unknown', 'names T-9 and gives no readable Rules'],
      ['Rules: level T-9 = Z\n', 'unknown', 'level T-9 = Z'],
    ];
    for (const [text, kind, why] of cases) {
      const c = compareLevel(B(), 'C', ds(dec('d/DEC-1.md', text)), 'T-9');
      expect(c.kind).toBe(kind);
      expect(c.possible.map((x) => x.why).join()).toContain(why);
    }
    expect(compareLevel(B(), 'C', ds(dec('d/DEC-1.md', 'Rules: level T-9 = C\n')), 'T-9')).toMatchObject({ kind: 'lowered', possible: [] });
    for (const text of ['Rules: none\n', 'Rules: level T-90 = C\n', 'Rules: gate T-9 merge approved\n']) {
      expect(compareLevel(B(), 'C', ds(dec('d/DEC-1.md', text)), 'T-9')).toMatchObject({ kind: 'lower', possible: [] });
    }
    const beside = compareLevel(B(), 'C', ds(dec('d/DEC-1.md', 'Rules: level T-9: C\n'), dec('d/DEC-2.md', 'Rules: level T-9 = C\n')), 'T-9');
    expect(beside).toMatchObject({ kind: 'lowered', decision: 'd/DEC-2.md', possible: [{ path: 'd/DEC-1.md' }] });
  });

  it('change 3: "possibly A" for an unreadable levels.md only when a scope path could match an item', () => {
    const unreadable: FileRead = { kind: 'unreadable', reason: 'EACCES' };
    for (const path of ['/abs/x.ts', '../x.ts']) {
      const p = proposeLevel(input([path], { levels: unreadable }));
      expect(lvl(p)).toBe('D');
      expect(p.facts.join()).toContain('process/input/levels.md: could not be read (EACCES)');
      expect(compareLevel(p, 'D', ds(), 'T-9').kind).toBe('at-least');
    }
    const readme = proposeLevel(input(['README.md'], { levels: unreadable }));
    expect(lvl(readme)).toBe('at least D');
    expect(readme.kind === 'level' && readme.lowerBound?.couldGive).toBe('A');
  });

  it('change 3: an unclassified path is not followed by "the scope names no module"', () => {
    const p = proposeLevel(input(['zzz'], { kindUnknown: { zzz: 'EACCES' } }));
    expect(p.facts.join('\n')).not.toContain('the scope names no module');
    expect(proposeLevel(input(['docs/'])).facts.join('\n')).toContain('the scope names no module');
  });
});
