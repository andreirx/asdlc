import { readFileSync } from 'node:fs';
import { padTables } from '../tools/test-fixtures.js';
import { packWords, neverSees, parsePacks, tableWithHeader } from './packs.js';

const PACKS_TEXT = readFileSync(new URL('../../template/process/prompts/packs.md', import.meta.url), 'utf-8');
const PACKS = parsePacks(PACKS_TEXT);

describe('packs.md (the template) parses into role × level → words', () => {
  it('knows every selector word the role rows use', () => {
    const used = new Set<string>();
    for (const [, row] of PACKS.roles) for (const [, ws] of row.byLevel) ws.forEach((w) => used.add(w));
    for (const [, ws] of PACKS.purposes) ws.forEach((w) => used.add(w));
    const unknown = [...used].filter((w) => !PACKS.selectors.has(w) && w !== 'PROCESS.md');
    expect(unknown).toEqual([]);
  });
  it('inherits lower levels and adds the purpose rows', () => {
    expect(packWords(PACKS, 'builder', 'D')).toEqual(['task', 'ledger', 'procedure']);
    expect(packWords(PACKS, 'builder', 'C', 'specify')).toEqual(['task', 'ledger', 'procedure', 'llrs', 'depslice', 'hints', 'hlrs', 'conception',
        'human']);
    expect(packWords(PACKS, 'builder', 'B', 'revise')).toContain('failure-modes');
    expect(packWords(PACKS, 'builder', 'B', 'revise')).toContain('review');
    expect(packWords(PACKS, 'trace-verifier', 'C')).toEqual(['trace', 'task', 'tests']);
    expect(packWords(PACKS, 'bookkeeper', 'A')).toEqual(['transcript']);
    expect(packWords(PACKS, 'manager', 'D')).toEqual(['PROCESS.md', 'task', 'findings', 'summary', 'gate', 'human']);
  });
  it('keeps the never-sees prose per role', () => {
    expect(neverSees(PACKS, 'reviewer')).toMatch(/transcript/);
    expect(neverSees(PACKS, 'bookkeeper')).toMatch(/repository/);
  });
});

describe('a table is found by the cells of its header row (T-007, second correction)', () => {
  it('packs.md with its cells padded, as an editor saves it, reads the same', () => {
    const padded = padTables(PACKS_TEXT);
    expect(padded).not.toBe(PACKS_TEXT);
    expect(padded).toMatch(/^\| Word +\| Resolves to +\|$/m);
    expect(PACKS.selectors.size).toBeGreaterThan(5);
    expect(PACKS.roles.size).toBeGreaterThan(5);
    expect(PACKS.purposes.size).toBeGreaterThan(3);
    expect(parsePacks(padded)).toEqual(PACKS);
  });

  it('matches whole header cells, whatever the spacing and the separator width; prose around is ignored', () => {
    const plain = 'Some prose | with a bar.\n\n| Role | D |\n|---|---|\n| builder | task |\n\nAfter.\n';
    const spaced = 'Some prose | with a bar.\n\n|  Role   |   D  |\n| ------- | ---- |\n|   builder | task   |\n\nAfter.\n';
    expect(tableWithHeader(plain, ['Role', 'D'])).toEqual([['Role', 'D'], ['builder', 'task']]);
    expect(tableWithHeader(spaced, ['Role', 'D'])).toEqual([['Role', 'D'], ['builder', 'task']]);
    expect(tableWithHeader(spaced, ['Role'])).toEqual([['Role', 'D'], ['builder', 'task']]);
    expect(tableWithHeader('| Role, purpose | Adds |\n|---|---|\n| a | b |\n', ['Role'])).toEqual([]); // a cell is matched whole
    expect(tableWithHeader('no table here\n', ['Role'])).toEqual([]);
  });
});
