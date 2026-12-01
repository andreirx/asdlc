import { headerList, headerValue, readHeader, textNamesId } from './record.js';

describe('lenient record headers (PROCESS.md §2)', () => {
  const REC = `# T-001 — a task

state: Built
Level:   C
Owner: builder claude/claude-opus-5-5
Depends on: T-000, T-002
Files: src/a.ts src/b.ts

Prose begins here. Result: not a header line.
`;
  it('reads keys regardless of case, spacing and order; stops at the first blank line', () => {
    const h = readHeader(REC);
    expect(headerValue(h, 'State')).toBe('Built');
    expect(headerValue(h, 'level')).toBe('C');
    expect(headerValue(h, 'depends-on')).toBe('T-000, T-002');
    expect(headerValue(h, 'Result')).toBeUndefined();
  });
  it('lists comma- or space-separated values', () => {
    const h = readHeader(REC);
    expect(headerList(h, 'Depends On')).toEqual(['T-000', 'T-002']);
    expect(headerList(h, 'files')).toEqual(['src/a.ts', 'src/b.ts']);
    expect(headerList(h, 'absent')).toEqual([]);
  });
  it('a record with no header, a damaged header, or extra keys reads without error', () => {
    expect(headerValue(readHeader('Just prose.\n\nMore prose.'), 'State')).toBeUndefined();
    expect(headerValue(readHeader('State Built\nLevel: C\n'), 'Level')).toBeUndefined(); // prose began on line 1
    expect(headerValue(readHeader('Level: C\nState Built\n'), 'Level')).toBe('C');       // the damaged line ends the header
    expect(headerValue(readHeader('Colour: blue\nState: built\n'), 'state')).toBe('built');
  });
  it('a line the bookkeeper appended later in the record fills a missing key only', () => {
    const text = 'Result: revise\n\nRationale.\n\nFilled by bookkeeper 2026-11-29:\nCandidate: abc+def\n\nFilled by bookkeeper 2026-11-29:\nResult: approved\n';
    const h = readHeader(text);
    expect(headerValue(h, 'candidate')).toBe('abc+def');
    expect(headerValue(h, 'Result')).toBe('revise'); // the role's verdict is never replaced
  });
  it('a bookkeeper block quoted inside a fenced example is prose', () => {
    const text = 'Result: revise\n\nHow the bookkeeper writes:\n\n```\nFilled by bookkeeper <date>:\nCandidate: example+only\n```\n';
    expect(headerValue(readHeader(text), 'candidate')).toBeUndefined();
  });
  it.each([
    ['tilde fence', '~~~\nFilled by bookkeeper <date>:\nResult: approved\n~~~\n'],
    ['four-backtick fence', '````md\nFilled by bookkeeper <date>:\nResult: approved\n````\n'],
    ['fence indented by two spaces', '  ```\nFilled by bookkeeper <date>:\nResult: approved\n  ```\n'],
    ['longer closing fence', '```\nFilled by bookkeeper <date>:\nResult: approved\n`````\n'],
    ['unclosed fence runs to the end', '```\nFilled by bookkeeper <date>:\nResult: approved\n'],
    ['a shorter fence inside does not close it', '````\n```\nFilled by bookkeeper <date>:\nResult: approved\n````\n'],
  ])('a record with no verdict never acquires one from an example (%s)', (_name, example) => {
    const text = 'Task: T-001\n\nNo verdict here. Example:\n\n' + example;
    expect(headerValue(readHeader(text), 'Result')).toBeUndefined();
  });
  it('a filled line after a closed fence still fills', () => {
    const text = 'Task: T-001\n\n```\nexample\n```\n\nFilled by bookkeeper 2026-11-30:\nCandidate: abc+def\n';
    expect(headerValue(readHeader(text), 'candidate')).toBe('abc+def');
  });
});

describe('textNamesId: an id as a whole token (T-027, the disposition of F-040; LLR-051 correction of 2026-12-01)', () => {
  it.each([
    // a colon after the id: white space or the end of the text after it names the id; any other character does not
    ['// LLR-046: both halves hold', 'LLR-046', true],
    ["describe('LLR-040: the level check (T-024)'", 'LLR-040', true],
    ['the merge of T-9:', 'T-9', true],
    ['T-9:\tnext', 'T-9', true],
    ['T-9:\nnext', 'T-9', true],
    ['`T-9:trace:test:src/a.test.ts`', 'T-9', false],
    ['T-9::x', 'T-9', false],
    ['T-9:trace', 'T-9:trace', true],
    ['T-9:trace:LLR-1', 'T-9:trace', false],
    // unchanged: a longer id, a dotted suffix, a word around the id, a prefix
    ['T-90 is another task', 'T-9', false],
    ['T-9.1 is a sub-item', 'T-9', false],
    ['the merge of T-9.', 'T-9', true],
    ['R-T-026-1 change 1', 'T-026', false],
    ['R-LLR-901-1', 'LLR-901', false],
    ['gate T-9 merge approved', 'T-9', true],
    ['x:T-9 y', 'T-9', false],
  ])('%j names %s: %s', (text, id, expected) => {
    expect(textNamesId(text, id)).toBe(expected);
  });
});
