/**
 * `process/input/assignments.md`, read (LLR-001): which provider and model
 * plays a role. The file is the human's; this module only reads its table,
 * leniently. A cell that names no `provider / model` pair is `unassigned`
 * with the cell's own words as the reason — never a failure.
 *
 * @module core
 * @maturity PROTOTYPE
 */

import { tableWithHeader } from './packs.js';
import type { Role } from './task.js';

export type Assignment =
  | { readonly kind: 'assigned'; readonly provider: string; readonly model: string; readonly effort: string | undefined; readonly column: string }
  | { readonly kind: 'unassigned'; readonly reason: string };

const PAIR = /^([a-z][a-z0-9-]*)\s*\/\s*([A-Za-z0-9][A-Za-z0-9._-]*)/;

/**
 * The role's cell in one column of the table. `columnWord` selects a column by
 * a word of its heading (case does not matter); without it the `Default`
 * column is used. A cell may offer alternatives ("x / m, or y / n when …"):
 * the first pair is the assignment. "the reviewer's provider and model" is
 * followed to that role's `Default` cell.
 */
export function resolveAssignment(text: string, role: Role, columnWord?: string): Assignment {
  const table = tableWithHeader(text, ['Role']);
  const header = table[0];
  if (!header) return { kind: 'unassigned', reason: 'assignments.md has no role table' };
  const want = (columnWord ?? 'default').toLowerCase();
  const col = header.findIndex((h, i) => i > 0 && h.toLowerCase().includes(want));
  if (col < 0) return { kind: 'unassigned', reason: `assignments.md has no column named "${columnWord}"` };
  const rowOf = (r: Role): string[] | undefined => table.slice(1).find((row) => (row[0] ?? '').split('/').map((s) => s.trim()).includes(r));
  const read = (r: Role, c: number, hops: number): Assignment => {
    const cell = (rowOf(r)?.[c] ?? '').replace(/`/g, '').trim();
    if (cell === '' || cell === '—') return { kind: 'unassigned', reason: `assignments.md names nothing for ${r} in column "${header[c]}"` };
    const pair = PAIR.exec(cell);
    if (pair) {
      const first = cell.split(/,\s*or\s|\sor\s/)[0] ?? cell;
      return { kind: 'assigned', provider: pair[1]!, model: pair[2]!, effort: /effort\s+([a-z]+)/i.exec(first)?.[1], column: header[c] ?? '' };
    }
    const other = /the (builder|reviewer)'s provider and model/.exec(cell)?.[1] as Role | undefined;
    if (other && hops < 2) return read(other, header.findIndex((h, i) => i > 0 && h.toLowerCase().includes('default')), hops + 1);
    return { kind: 'unassigned', reason: `assignments.md does not name a provider and model for ${r}: "${cell}"` };
  };
  return read(role, col, 0);
}

/** PROCESS.md §11: the provisional time limit, used when assignments.md gives no readable one (LLR-022). */
export const FALLBACK_TIME_LIMIT_MINUTES = 20;

/**
 * The time limit of a run (LLR-022): the first number followed by `min` or `minutes` in the first line of
 * assignments.md that starts with `Timeouts:` (case and leading spaces do not matter). `sentence` is that line,
 * trimmed, for the notice to quote. `unread` when the line or the number is not there: never an error (HLR-000 §4.5).
 * What a limit does is LLR-023: a point to check progress, not a kill.
 */
export type TimeLimit =
  | { readonly kind: 'read'; readonly minutes: number; readonly sentence: string }
  | { readonly kind: 'unread' };

export function readTimeLimit(text: string): TimeLimit {
  const line = text.split('\n').find((l) => /^\s*timeouts:/i.test(l));
  if (line === undefined) return { kind: 'unread' };
  const m = /(\d+(?:\.\d+)?)\s*min(?:ute)?s?\b/i.exec(line);
  const minutes = m ? Number(m[1]) : NaN;
  return Number.isFinite(minutes) && minutes > 0 ? { kind: 'read', minutes, sentence: line.trim() } : { kind: 'unread' };
}
