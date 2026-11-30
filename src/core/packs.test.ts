import { readFileSync } from 'node:fs';
import { packWords, neverSees, parsePacks } from './packs.js';

const PACKS = parsePacks(readFileSync(new URL('../../template/process/prompts/packs.md', import.meta.url), 'utf-8'));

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
