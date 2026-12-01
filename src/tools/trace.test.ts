/**
 * T-027: test cases from the syntax tree (LLR-052 "The test cases"; DDD-007 D-4, D-7). The texts are written here; the
 * shipped `testCasesOf` parses them with the one parse helper of `tools/depgraph`.
 */
import { testCasesOf } from './trace.js';

const casesOf = async (text: string, path = 'src/x.test.ts') => {
  const r = (await testCasesOf(new Map([[path, text]]))).get(path)!;
  if (r.kind !== 'cases') throw new Error(r.reason);
  return r.cases;
};

describe('T-027 tools/trace: test cases (LLR-052, DDD-007 D-4)', () => {
  it('LLR-052: it and test, with .only .skip .todo .concurrent; the line of the call; the enclosing describe titles, outermost first', async () => {
    const cs = await casesOf([
      "describe('outer (T-9)', () => {",
      "  describe.skip('inner', () => {",
      "    it('a', () => {});",
      "    test.only('b', () => {});",
      '  });',
      "  it.todo('c');",
      "  test.concurrent.skip('d', async () => {});",
      '});',
      "it('top', () => {});",
    ].join('\n'));
    expect(cs.map((c) => [c.line, c.title, c.describeTitles])).toEqual([
      [3, 'a', ["'outer (T-9)'", "'inner'"]],
      [4, 'b', ["'outer (T-9)'", "'inner'"]],
      [6, 'c', ["'outer (T-9)'"]],
      [7, 'd', ["'outer (T-9)'"]],
      [9, 'top', []],
    ]);
    expect(cs[0]!.callText).toBe("it('a', () => {})");
  });

  it('LLR-052: it.each(table)(title, fn) is one case, the outer call; describe.each nests like describe', async () => {
    const cs = await casesOf([
      "describe.each([[1]])('table %s (LLR-1)', () => {",
      "  it.each([[1], [2]])('row %s', (n) => {});",
      '});',
    ].join('\n'));
    expect(cs).toHaveLength(1);
    expect(cs[0]).toEqual({ line: 2, title: 'row %s', callText: "it.each([[1], [2]])('row %s', (n) => {})", describeTitles: ["'table %s (LLR-1)'"] });
  });

  it('LLR-052: a title that is not a plain string is its source text; a call over several lines keeps its whole text', async () => {
    const cs = await casesOf("const id = 'LLR-1';\nit(`case ${id}`, () => {\n  expect(1).toBe(1);\n});\n");
    expect(cs).toEqual([{ line: 2, title: '`case ${id}`', callText: 'it(`case ${id}`, () => {\n  expect(1).toBe(1);\n})', describeTitles: [] }]);
  });

  it('LLR-052: other calls named it/test are not cases (a member, a helper); a file with no case gives none', async () => {
    expect(await casesOf("obj.it('x');\nexpect.it('y');\nfunction helper() { return 1; }\n")).toEqual([]);
  });

  it('LLR-052 unknown: a file with a syntax error → "does not parse", no case', async () => {
    const r = (await testCasesOf(new Map([['src/bad.test.ts', "it('a', () => {\n"]]))).get('src/bad.test.ts');
    expect(r).toEqual({ kind: 'unknown', reason: 'does not parse' });
  });
});
