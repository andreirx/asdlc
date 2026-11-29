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
  it('a line the bookkeeper appended later in the record is read', () => {
    const text = 'Result: approved\n\nRationale.\n\nFilled by bookkeeper 2026-11-29:\nCandidate: abc+def\n';
    expect(headerValue(readHeader(text), 'candidate')).toBe('abc+def');
  });
});
