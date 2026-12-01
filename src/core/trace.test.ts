/**
 * T-027: the trace at B and A, pure (LLR-051, LLR-052, LLR-053 and their corrections; DDD-007 D-7). Each case builds
 * plain facts — no repository — and checks the links, the rule of absence, the derived items and the findings by level.
 */
import { depthFindings, depthPassDetail, flaggedDerived, renderDepthTrace, requirementIds, traceAtDepth, type DepthInput, type TestCases, type TraceDepthFacts } from './trace.js';
import { textNamesId } from './record.js';

const T = 'T-9';
const llr = (id: string, header: string, body = ''): { path: string; text: string } => ({ path: `process/output/llr/${id}.md`, text: `${header}\n\n# ${id}\n${body}` });
const cases = (...cs: { line: number; title: string; describe?: string[]; call?: string }[]): TestCases =>
  ({ kind: 'cases', cases: cs.map((c) => ({ line: c.line, title: c.title, callText: c.call ?? `it('${c.title}', () => {})`, describeTitles: c.describe ?? [] })) });

interface Opts {
  level?: 'B' | 'A';
  hlrLine?: string | null;
  llrs?: { path: string; text: string }[];
  unassigned?: { path: string; text: string }[];
  unreadableLlrs?: string[];
  code?: TraceDepthFacts['change'];
  testCases?: [string, TestCases][];
  tests?: string[] | undefined;
  byLlr?: [string, string[]][];
  llrNames?: string[] | { unreadable: string };
}
function input(o: Opts = {}): DepthInput {
  const llrs = o.llrs ?? [llr('LLR-a', `Parent: HLR-000\nTask: ${T}`)];
  const names = Array.isArray(o.llrNames) ? o.llrNames : [...llrs, ...(o.unassigned ?? [])].map((r) => r.path.split('/').pop()!);
  return {
    task: T,
    level: o.level ?? 'B',
    taskRecord: { path: `process/output/tasks/${T}/task.md`, text: `# T-9\n\n${o.hlrLine === null ? '' : `HLR: ${o.hlrLine ?? 'HLR-000'}\n`}Tests: src/a.test.ts\n\nThe function a returns 2.\n` },
    llrs,
    unassignedLlrs: o.unassigned ?? [],
    testLinks: { tests: o.tests === undefined && 'tests' in o ? undefined : o.tests ?? ['src/a.test.ts'], missingTests: [], byLlr: new Map(o.byLlr ?? [['LLR-a', ['src/a.test.ts']]]) },
    depth: {
      baseline: 'the start commit abc',
      change: o.code ?? { kind: 'known', code: [{ path: 'src/a.ts', text: '// LLR-a\nexport const a = 2;\n' }], changedTests: [] },
      testCases: new Map(o.testCases ?? [['src/a.test.ts', cases({ line: 2, title: 'a returns 2 (LLR-a)' })]]),
      requirementFiles: {
        llr: o.llrNames !== undefined && !Array.isArray(o.llrNames) ? { kind: 'unreadable', reason: o.llrNames.unreadable } : { kind: 'names', names },
        tasks: { kind: 'names', names: [T, 'T-8'] },
        hlr: { kind: 'names', names: ['HLR-000-asdlc.md', 'README.md'] },
      },
      unreadableLlrs: o.unreadableLlrs ?? [],
    },
  };
}
const trace = (o: Opts = {}) => traceAtDepth(input(o));
const findingIds = (o: Opts = {}): string[] => depthFindings(trace(o)).findings.map((f) => f.id);

describe('T-027 core/trace (LLR-051, LLR-052, LLR-053)', () => {
  describe('LLR-051: the four-step links at B', () => {
    it('LLR-051: LLR-a linked HLR-000 → src/a.ts → src/a.test.ts; LLR-b named by no code → "no code"; the title names level B', () => {
      const t = trace({ llrs: [llr('LLR-a', `Parent: HLR-000\nTask: ${T}`), llr('LLR-b', `Parent: HLR-000\nTask: ${T}`)], byLlr: [['LLR-a', ['src/a.test.ts']], ['LLR-b', ['src/a.test.ts']]] });
      const text = renderDepthTrace(t);
      expect(text).toContain('# Trace — T-9 (level B: HLR → LLR → code → test)');
      expect(text).toContain('| LLR-a | HLR-000 | src/a.ts | src/a.test.ts | linked |');
      expect(text).toContain('| LLR-b | HLR-000 | none | src/a.test.ts | no code |');
      expect(findingIds({ llrs: [llr('LLR-a', `Parent: HLR-000\nTask: ${T}`), llr('LLR-b', `Parent: HLR-000\nTask: ${T}`)] })).toEqual(['trace:nocode:LLR-b']);
    });

    it('LLR-051: Parent HLR-999 → "parent not an HLR of T-9"; HLR-001 with no LLR → a "no LLR" row and trace:hlr:HLR-001', () => {
      const t = trace({ hlrLine: 'HLR-000 HLR-001', llrs: [llr('LLR-a', `Parent: HLR-000\nTask: ${T}`), llr('LLR-c', `Parent: HLR-999\nTask: ${T}\n\n// LLR-c`)], code: { kind: 'known', code: [{ path: 'src/a.ts', text: 'LLR-a LLR-c' }], changedTests: [] }, byLlr: [['LLR-a', ['src/a.test.ts']], ['LLR-c', ['src/a.test.ts']]] });
      const text = renderDepthTrace(t);
      expect(text).toContain('| LLR-c | HLR-999 | src/a.ts | src/a.test.ts | parent not an HLR of T-9 |');
      expect(text).toContain('| HLR-001 | — | — | — | no LLR |');
      expect(depthFindings(t).findings.map((f) => f.id)).toEqual(['trace:hlr:HLR-001']);
    });

    it('LLR-051: an id inside a longer token (R-LLR-a-1) is not a link (textNamesId)', () => {
      const t = trace({ code: { kind: 'known', code: [{ path: 'src/a.ts', text: '// R-LLR-a-1 change 1\n' }], changedTests: [] } });
      expect(t.llrRows[0]!.codeStep).toEqual({ kind: 'missing' });
      expect(findingIds({ code: { kind: 'known', code: [{ path: 'src/a.ts', text: '// R-LLR-a-1 change 1\n' }], changedTests: [] } })).toEqual(['trace:nocode:LLR-a']);
    });

    it('LLR-051 unknown: the change cannot be read → every code step unknown with the reason, no "no code", no nocode finding', () => {
      const t = trace({ code: { kind: 'unknown', reason: 'start commit zzz is not a commit in this repository' } });
      expect(t.llrRows[0]!.codeStep).toEqual({ kind: 'unknown', why: 'the change could not be read: start commit zzz is not a commit in this repository' });
      expect(renderDepthTrace(t)).not.toContain('no code');
      const d = depthFindings(t);
      expect(d.findings).toEqual([]);
      expect(d.unknown.join(' ')).toContain('start commit zzz');
    });

    it('LLR-051 unknown: an LLR without Parent → its parent step unknown, Parent listed', () => {
      const t = trace({ llrs: [llr('LLR-a', `Task: ${T}`)] });
      expect(t.llrRows[0]!.parentStep.kind).toBe('unknown');
      expect(t.unknownKeys).toContainEqual({ record: 'process/output/llr/LLR-a.md', key: 'Parent' });
    });
  });

  describe('LLR-051 correction: the rule of absence', () => {
    it('the only LLR has no Parent → the HLR-000 step unknown naming it, no "no LLR" row, no trace:hlr', () => {
      const t = trace({ llrs: [llr('LLR-a', `Task: ${T}`)] });
      expect(t.hlrRows).toEqual([{ id: 'HLR-000', step: { kind: 'unknown', why: 'not read: process/output/llr/LLR-a.md (Parent)' } }]);
      expect(renderDepthTrace(t)).not.toContain('no LLR');
      expect(depthFindings(t).findings.map((f) => f.id)).not.toContain('trace:hlr:HLR-000');
    });

    it('a possible member whose Parent names the HLR, or cannot be read, or whose file cannot be read → unknown, no finding', () => {
      const other = [llr('LLR-a', `Parent: HLR-001\nTask: ${T}`)];
      const naming = trace({ llrs: other, unassigned: [llr('LLR-p', 'Parent: HLR-000')] });
      expect(naming.hlrRows[0]!.step).toEqual({ kind: 'unknown', why: 'not read: process/output/llr/LLR-p.md (Task)' });
      expect(trace({ llrs: other, unassigned: [llr('LLR-p', '')] }).hlrRows[0]!.step.kind).toBe('unknown');
      const unreadable = trace({ llrs: other, unreadableLlrs: ['process/output/llr/LLR-q.md'] });
      expect(unreadable.hlrRows[0]!.step).toEqual({ kind: 'unknown', why: 'not read: process/output/llr/LLR-q.md (file)' });
      expect(unreadable.unknownKeys).toContainEqual({ record: 'process/output/llr/LLR-q.md', key: '(file could not be read)' });
      for (const t of [naming, unreadable]) expect(depthFindings(t).findings.map((f) => f.id)).not.toContain('trace:hlr:HLR-000');
    });

    it('complete facts still report: a possible member with Parent HLR-002 cannot give HLR-001 → "no LLR", trace:hlr:HLR-001', () => {
      const t = trace({ hlrLine: 'HLR-000 HLR-001', unassigned: [llr('LLR-p', 'Parent: HLR-002')] });
      expect(t.hlrRows.find((h) => h.id === 'HLR-001')!.step).toEqual({ kind: 'missing' });
      expect(depthFindings(t).findings.map((f) => f.id)).toContain('trace:hlr:HLR-001');
    });

    it('a code item that cannot be read, and no readable one naming LLR-a → the code step unknown naming it, no "no code"', () => {
      const t = trace({ code: { kind: 'known', code: [{ path: 'src/b.ts', unreadable: 'EACCES: permission denied' }], changedTests: [] } });
      expect(t.llrRows[0]!.codeStep).toEqual({ kind: 'unknown', why: 'src/b.ts (EACCES: permission denied) could not be read' });
      expect(depthFindings(t).findings).toEqual([]);
    });

    it('task.md without an HLR line, LLR-c with Parent HLR-999 → the parent step unknown, HLR listed, not under item 2', () => {
      const t = trace({ hlrLine: null, llrs: [llr('LLR-c', `Parent: HLR-999\nTask: ${T}`)], code: { kind: 'known', code: [{ path: 'src/a.ts', text: 'LLR-c' }], changedTests: [] } });
      expect(t.llrRows[0]!.parentStep).toEqual({ kind: 'unknown', why: 'the HLR line of task.md could not be read' });
      expect(t.unknownKeys).toContainEqual({ record: `process/output/tasks/${T}/task.md`, key: 'HLR' });
      expect(t.derived.filter((d) => d.kind === 'requirement with no parent')).toEqual([]);
      expect(renderDepthTrace(t)).not.toContain('parent not an HLR');
    });

    it('LLR → test keeps LLR-011\'s rule: Tests unreadable → the test step unknown', () => {
      expect(trace({ tests: undefined }).llrRows[0]!.testStep).toEqual({ kind: 'unknown', why: 'Tests could not be read' });
    });
  });

  describe('LLR-052: the derived items and the DERIVED flag', () => {
    const planted = (title: string, opts: Opts = {}): Opts => ({ ...opts, testCases: [['src/a.test.ts', cases({ line: 3, title, describe: ["'parser'"] })]] });

    it('LLR-052 planted: a test case naming no id → "src/a.test.ts:3 \'reads a name\' — not flagged derived"', () => {
      const text = renderDepthTrace(trace(planted('reads a name', { level: 'A' })));
      expect(text).toContain("- Test with no requirement: src/a.test.ts:3 'reads a name' — not flagged derived");
    });

    it('LLR-052 counterexamples: DERIVED → flagged; (LLR-a) existing, or inside describe(\'T-9\') → not listed; LLR-999 with no file → listed', () => {
      expect(trace(planted('DERIVED: reads a name')).derived).toEqual([expect.objectContaining({ kind: 'test with no requirement', state: 'flagged derived' })]);
      expect(trace(planted('reads a name (LLR-a)')).derived).toEqual([]);
      expect(trace({ testCases: [['src/a.test.ts', cases({ line: 3, title: 'reads a name', describe: ["'T-9'"] })]] }).derived).toEqual([]);
      expect(trace(planted('reads a name (LLR-999)')).derived).toEqual([expect.objectContaining({ state: 'not flagged derived' })]);
    });

    it('LLR-052: lower-case "derived" is not the flag; "DERIVED PROPOSAL" and "DERIVED:" are, "UNDERIVED" is not', () => {
      expect(trace(planted('derived name')).derived[0]!.state).toBe('not flagged derived');
      expect([flaggedDerived('DERIVED PROPOSAL'), flaggedDerived('// DERIVED: x'), flaggedDerived('UNDERIVED'), flaggedDerived('derived')]).toEqual([true, true, false, false]);
    });

    it('LLR-052 code: a changed file naming no requirement of the task → item 3 not flagged; with // DERIVED: → flagged; naming the task id → not listed', () => {
      const code = (text: string): Opts => ({ code: { kind: 'known', code: [{ path: 'src/a.ts', text: 'LLR-a' }, { path: 'src/b.ts', text }], changedTests: [] } });
      expect(trace(code('export const b = 1;\n')).derived).toEqual([expect.objectContaining({ kind: 'code with no requirement of the task', location: 'src/b.ts:1', state: 'not flagged derived' })]);
      expect(trace(code('// DERIVED: a helper\n')).derived[0]!.state).toBe('flagged derived');
      // the disposition of F-040 (LLR-051 correction): "T-9: …" names T-9; before it, the file was listed here
      expect(trace(code('// T-9: the helper\nexport const b = 1;\n')).derived).toEqual([]);
      expect(trace(code('// T-9:helper\nexport const b = 1;\n')).derived).toEqual([expect.objectContaining({ state: 'not flagged derived' })]);
      expect(trace(code('// for T-9, the helper\n')).derived).toEqual([]);
    });

    it('LLR-052 LLR: "DERIVED PROPOSAL" → item 1; DERIVED only inside a fenced block → not flagged', () => {
      expect(trace({ llrs: [llr('LLR-a', `Parent: HLR-000\nTask: ${T}`, 'DERIVED PROPOSAL (not entailed by HLR-000).')] }).derived).toEqual([expect.objectContaining({ kind: 'derived requirement', state: 'flagged derived', note: 'Parent HLR-000' })]);
      expect(trace({ llrs: [llr('LLR-a', `Parent: HLR-000\nTask: ${T}`, '```\nDERIVED\n```')] }).derived).toEqual([]);
    });

    it('LLR-052 unknown: a test file that does not parse → listed unknown with the reason, no "not flagged" entry', () => {
      const t = trace({ testCases: [['src/a.test.ts', { kind: 'unknown', reason: 'does not parse' }]] });
      expect(t.derived).toEqual([expect.objectContaining({ location: 'src/a.test.ts', state: 'unknown', note: 'does not parse' })]);
      expect(renderDepthTrace(t)).toContain('- Test with no requirement: src/a.test.ts — unknown (does not parse)');
    });

    it('LLR-052: a test file with no test case → "no test case found", not counted', () => {
      const t = trace({ testCases: [['src/a.test.ts', { kind: 'cases', cases: [] }]] });
      expect(renderDepthTrace(t)).toContain('src/a.test.ts — no test case found');
      expect(depthPassDetail(t)).not.toContain('derived items');
    });

    it('LLR-052: the same section at B and at A; "None." when empty', () => {
      const derivedOf = (level: 'B' | 'A'): string => renderDepthTrace(trace(planted('reads a name', { level }))).split('## Derived (reported upward)')[1]!;
      expect(derivedOf('B')).toBe(derivedOf('A'));
      expect(renderDepthTrace(trace())).toContain('## Derived (reported upward)\n\nNone.\n');
    });

    it('LLR-052 correction: a changed file naming only a possible member LLR-p → item 3 unknown naming LLR-p\'s Task', () => {
      const t = trace({ level: 'A', unassigned: [llr('LLR-p', 'Parent: HLR-000')], code: { kind: 'known', code: [{ path: 'src/a.ts', text: 'LLR-a' }, { path: 'src/b.ts', text: '// LLR-p\n' }], changedTests: [] } });
      expect(t.derived).toEqual([expect.objectContaining({ location: 'src/b.ts:1', state: 'unknown', note: 'it names LLR-p (process/output/llr/LLR-p.md: Task could not be read)' })]);
      expect(depthFindings(t).findings.map((f) => f.id)).not.toContain('trace:code:src/b.ts');
    });

    it('D-3: ids are the files\' names (HLR-000-asdlc gives HLR-000-asdlc and HLR-000); a folder that cannot be listed makes an unlinked case unknown', () => {
      const { ids } = requirementIds({ llr: { kind: 'names', names: ['LLR-a.md', 'README.md'] }, tasks: { kind: 'names', names: ['T-9'] }, hlr: { kind: 'names', names: ['HLR-000-asdlc.md', 'README.md'] } });
      expect([...ids].sort()).toEqual(['HLR-000', 'HLR-000-asdlc', 'LLR-a', 'T-9']);
      // B-T-027-1 on D-3: textNamesId applied to the id set directly
      expect([textNamesId('(LLR-a)', 'LLR-a'), textNamesId('(HLR-000-asdlc)', 'HLR-000-asdlc'), textNamesId('(HLR-000-asdlc)', 'HLR-000')]).toEqual([true, true, false]);
      expect(trace(planted('reads it (HLR-000-asdlc)')).derived).toEqual([]);
      expect(trace(planted('reads a name', { llrNames: { unreadable: 'EACCES' } })).derived).toEqual([expect.objectContaining({ state: 'unknown' })]);
    });
  });

  describe('LLR-053: the findings by level', () => {
    const plantedA = (level: 'B' | 'A', title = 'reads a name'): Opts => ({ level, testCases: [['src/a.test.ts', cases({ line: 3, title })]] });

    it('LLR-053 planted, A: a test case with no requirement → trace:test:src/a.test.ts naming its line and title', () => {
      expect(depthFindings(trace(plantedA('A'))).findings).toEqual([{ id: 'trace:test:src/a.test.ts', text: "src/a.test.ts holds test cases with no requirement, not flagged DERIVED: line 3 'reads a name'" }]);
    });

    it('LLR-053: flagged DERIVED at A → no finding, the detail counts one derived item; at B the planted case → no finding, "1 derived items listed by `asdlc trace` …"', () => {
      const flagged = trace(plantedA('A', 'DERIVED: reads a name'));
      expect(depthFindings(flagged)).toEqual({ findings: [], unknown: [] });
      expect(depthPassDetail(flagged)).toBe('LLR-a → src/a.ts → src/a.test.ts; 1 derived items listed by `asdlc trace` in process/verification/trace/T-9.md');
      expect(depthFindings(trace(plantedA('B')))).toEqual({ findings: [], unknown: [] });
    });

    it('LLR-053, A: a changed file naming no requirement → trace:code:<path>; Parent HLR-999 → trace:parent:<LLR>; flagged → neither', () => {
      const t = trace({ level: 'A', llrs: [llr('LLR-a', `Parent: HLR-000\nTask: ${T}`), llr('LLR-c', `Parent: HLR-999\nTask: ${T}`)], code: { kind: 'known', code: [{ path: 'src/a.ts', text: 'LLR-a LLR-c' }, { path: 'src/b.ts', text: 'x' }], changedTests: [] }, byLlr: [['LLR-a', ['src/a.test.ts']], ['LLR-c', ['src/a.test.ts']]] });
      expect(depthFindings(t).findings.map((f) => f.id)).toEqual(['trace:parent:LLR-c', 'trace:code:src/b.ts']); // in the order of the derived items (item 2, then 3)
      const quiet = trace({ level: 'A', llrs: [llr('LLR-c', `Parent: HLR-999\nTask: ${T}`, 'DERIVED PROPOSAL')], code: { kind: 'known', code: [{ path: 'src/a.ts', text: 'LLR-c' }, { path: 'src/b.ts', text: '// DERIVED' }], changedTests: [] }, byLlr: [['LLR-c', ['src/a.test.ts']]], testCases: [['src/a.test.ts', cases({ line: 2, title: 'c (LLR-c)' })]] });
      expect(depthFindings(quiet).findings.map((f) => f.id)).toEqual(['trace:hlr:HLR-000']);
    });

    it('LLR-053: at B an unread test file does not make the check unknown; at A it does', () => {
      const o = (level: 'B' | 'A'): Opts => ({ level, testCases: [['src/a.test.ts', { kind: 'unknown', reason: 'does not parse' }]] });
      expect(depthFindings(trace(o('B'))).unknown).toEqual([]);
      expect(depthFindings(trace(o('A'))).unknown).toEqual(['src/a.test.ts: does not parse']);
    });

    it('LLR-053 correction, A: a changed file naming only a possible member → no trace:code, unknown', () => {
      const t = trace({ level: 'A', unassigned: [llr('LLR-p', 'Parent: HLR-001')], code: { kind: 'known', code: [{ path: 'src/a.ts', text: 'LLR-a' }, { path: 'src/b.ts', text: 'LLR-p' }], changedTests: [] } });
      const d = depthFindings(t);
      expect(d.findings).toEqual([]);
      expect(d.unknown.length).toBeGreaterThan(0);
    });
  });
});
