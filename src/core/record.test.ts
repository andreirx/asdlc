import { headerList, headerValue, readHeader } from './record.js';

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
