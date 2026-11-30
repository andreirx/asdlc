/**
 * LLR-001: provider and model per role, read leniently from the human's table.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { TEMPLATE_DIR } from '../tools/init.js';
import { FIXTURE_ASSIGNMENTS, padTables } from '../tools/test-fixtures.js';
import { readTimeLimit, resolveAssignment } from './assignments.js';
import { ROLES } from './task.js';

const TABLE = `# Assignments

| Role | Default | When the task is straightforward (few unknowns) | When the task is big or architectural |
|---|---|---|---|
| builder | claude / claude-opus-5-5, effort high | codex / gpt-6.1-sol | claude / claude-fable-5-2 (the pack then includes the vision) |
| reviewer | codex / gpt-6.1-sol | antigravity / gemini-4-hydrogen, or codex / gpt-6.1-terra when the task touches money | codex / gpt-6.1-sol |
| challenger | the reviewer's provider and model | — | — |
| rebutter | the builder's provider and model | — | — |
| req-verifier / trace-verifier / coverage-verifier | (owner: fill in; proposal: the reviewer's model, fresh session) | | |
| bookkeeper | \`codex\` / \`gpt-6.1-luna\`, effort low, read-only | | |
| manager | the human-started session | | |

Fallback reviewer: claude / claude-sonnet-5-5.
`;

describe('resolveAssignment', () => {
  it('reads the Default column: provider, model, effort', () => {
    expect(resolveAssignment(TABLE, 'builder')).toEqual({ kind: 'assigned', provider: 'claude', model: 'claude-opus-5-5', effort: 'high', column: 'Default' });
    expect(resolveAssignment(TABLE, 'reviewer')).toEqual({ kind: 'assigned', provider: 'codex', model: 'gpt-6.1-sol', effort: undefined, column: 'Default' });
    expect(resolveAssignment(TABLE, 'bookkeeper')).toMatchObject({ provider: 'codex', model: 'gpt-6.1-luna', effort: 'low' });
  });
  it('selects another column by a word of its heading; the first pair of a cell is the assignment', () => {
    expect(resolveAssignment(TABLE, 'builder', 'big')).toMatchObject({ provider: 'claude', model: 'claude-fable-5-2', effort: undefined });
    expect(resolveAssignment(TABLE, 'builder', 'Straightforward')).toMatchObject({ provider: 'codex', model: 'gpt-6.1-sol' });
    expect(resolveAssignment(TABLE, 'reviewer', 'straightforward')).toMatchObject({ provider: 'antigravity', model: 'gemini-4-hydrogen' });
  });
  it('follows "the reviewer\'s / the builder\'s provider and model" to that role\'s Default cell', () => {
    expect(resolveAssignment(TABLE, 'challenger')).toMatchObject({ kind: 'assigned', provider: 'codex', model: 'gpt-6.1-sol' });
    expect(resolveAssignment(TABLE, 'rebutter')).toMatchObject({ kind: 'assigned', provider: 'claude', model: 'claude-opus-5-5' });
  });
  it('a cell that names no pair, an empty cell, an unknown column and a missing table are unassigned with the reason — never an error', () => {
    expect(resolveAssignment(TABLE, 'trace-verifier')).toEqual({ kind: 'unassigned', reason: 'assignments.md does not name a provider and model for trace-verifier: "(owner: fill in; proposal: the reviewer\'s model, fresh session)"' });
    expect(resolveAssignment(TABLE, 'manager').kind).toBe('unassigned');
    expect(resolveAssignment(TABLE, 'challenger', 'big').kind).toBe('unassigned');
    expect(resolveAssignment(TABLE, 'builder', 'cheap')).toEqual({ kind: 'unassigned', reason: 'assignments.md has no column named "cheap"' });
    expect(resolveAssignment('prose only', 'builder').kind).toBe('unassigned');
  });
  it('reads the template\'s own assignments.md', async () => {
    const text = await readFile(join(TEMPLATE_DIR, 'process/input/assignments.md'), 'utf-8');
    expect(resolveAssignment(text, 'builder').kind).toBe('assigned');
    expect(resolveAssignment(text, 'reviewer').kind).toBe('assigned');
  });
  it('a table with its cells padded, as an editor saves it, resolves every role and column the same (T-007, second correction)', async () => {
    const template = await readFile(join(TEMPLATE_DIR, 'process/input/assignments.md'), 'utf-8');
    for (const text of [TABLE, FIXTURE_ASSIGNMENTS, template]) {
      const padded = padTables(text);
      expect(padded).toMatch(/^\| Role +\| Default +\|/m);
      for (const role of ROLES) for (const column of [undefined, 'straightforward', 'big', 'cheap']) {
        expect(resolveAssignment(padded, role, column)).toEqual(resolveAssignment(text, role, column));
      }
    }
    expect(resolveAssignment(padTables(TABLE), 'builder')).toEqual({ kind: 'assigned', provider: 'claude', model: 'claude-opus-5-5', effort: 'high', column: 'Default' });
  });
});


describe('readTimeLimit (LLR-022)', () => {
  const owner = 'Timeouts: 30 min per run; 120 min for tasks with long proofs (state it in the task record).';
  it('the first number followed by min or minutes in the first Timeouts line; the line is kept for the notice', () => {
    expect(readTimeLimit(`${TABLE}\n${owner}\n`)).toEqual({ kind: 'read', minutes: 30, sentence: owner });
    expect(readTimeLimit('  timeouts:   45 minutes\n')).toEqual({ kind: 'read', minutes: 45, sentence: 'timeouts:   45 minutes' });
    expect(readTimeLimit('Timeouts: 2 mins\nTimeouts: 9 min\n')).toMatchObject({ minutes: 2 });
  });
  it('unread when the line or the number is not there, never an error', () => {
    expect(readTimeLimit(TABLE)).toEqual({ kind: 'unread' });
    expect(readTimeLimit('Timeouts: none set yet\n')).toEqual({ kind: 'unread' });
    expect(readTimeLimit('Timeouts: 3 hours\n')).toEqual({ kind: 'unread' });
    expect(readTimeLimit('The Timeouts: 30 min are in the text\n')).toEqual({ kind: 'unread' });
    expect(readTimeLimit('')).toEqual({ kind: 'unread' });
  });
});
