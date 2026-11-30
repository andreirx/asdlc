/**
 * packs.md, read (PROCESS.md §3; prompts/packs.md). The file is the source:
 * three Markdown tables — the selector words, the role × level rows, the
 * purpose rows. This module parses them and answers "which selector words
 * does role r load at level l for purpose p"; resolving words to files is the
 * orient tool's (it needs the filesystem).
 *
 * @module core
 * @maturity PROTOTYPE
 */

import { LEVELS, type Level, type Purpose, type Role } from './task.js';

export interface Packs {
  /** selector word → how it resolves (the table's prose) */
  readonly selectors: ReadonlyMap<string, string>;
  /** role → level → words (as written, not yet inherited); `never` → the prose */
  readonly roles: ReadonlyMap<string, { readonly byLevel: ReadonlyMap<Level, readonly string[]>; readonly never: string }>;
  /** `role, purpose` → words added */
  readonly purposes: ReadonlyMap<string, readonly string[]>;
}

/** The cells of one table line, trimmed; spaces inside a cell are kept as one space. */
const cellsOf = (line: string): string[] => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim().replace(/\s+/g, ' '));
/** A separator row: every cell is dashes (any width) or empty. */
const isSeparator = (cells: readonly string[]): boolean => cells.every((c) => /^-+$/.test(c) || c === '');

function rows(lines: readonly string[]): string[][] {
  return lines.map(cellsOf).filter((r) => !isSeparator(r));
}

/**
 * A table found by the cells of its header row (brief §4: reading is lenient): the first line that starts with `|`
 * and whose first cells are `headerCells`, whatever the spacing inside the cells and the width of the separator row.
 * The table is that line and the `|` lines that follow it; the rest of the file is prose and ignored. The header row
 * is row 0; separator rows are left out.
 */
export function tableWithHeader(text: string, headerCells: readonly string[]): string[][] {
  const lines = text.split('\n');
  const want = headerCells.map((c) => c.trim().replace(/\s+/g, ' '));
  const isTableLine = (l: string): boolean => l.trim().startsWith('|');
  const at = lines.findIndex((l) => isTableLine(l) && want.every((c, i) => cellsOf(l)[i] === c));
  if (at < 0) return [];
  let end = at;
  while (end < lines.length && isTableLine(lines[end]!)) end++;
  return rows(lines.slice(at, end));
}
function tableAfter(text: string, headerCells: readonly string[]): string[][] {
  return tableWithHeader(text, headerCells).slice(1);
}

const stripCode = (s: string): string => s.replace(/`/g, '');
/** A cell lists words separated by commas; a parenthesis after a word is prose for people. */
const words = (cell: string): string[] => (cell.trim() === '—' || cell.trim() === '' ? [] : stripCode(cell).split(',').map((w) => w.trim().replace(/\s*\(.*$/, '')).filter((w) => w.length > 0 && w !== 'same'));

export function parsePacks(text: string): Packs {
  const selectors = new Map<string, string>();
  for (const r of tableAfter(text, ['Word'])) for (const w of stripCode(r[0] ?? '').split(',').map((s) => s.trim())) if (w) selectors.set(w, r[1] ?? '');
  const roles = new Map<string, { byLevel: Map<Level, readonly string[]>; never: string }>();
  for (const r of tableAfter(text, ['Role', 'D'])) {
    const byLevel = new Map<Level, readonly string[]>();
    LEVELS.forEach((lvl, i) => byLevel.set(lvl, words(r[i + 1] ?? '')));
    roles.set(r[0] ?? '', { byLevel, never: r[5] ?? '' });
  }
  const purposes = new Map<string, readonly string[]>();
  for (const r of tableAfter(text, ['Role, purpose'])) {
    const m = /^([a-z-]+),\s*`?([a-z-]+)`?/.exec(r[0] ?? '');
    const always = /^([a-z-]+) \(always\)/.exec(r[0] ?? '');
    const key = m ? `${m[1]},${m[2]}` : always ? `${always[1]},*` : (r[0] ?? '');
    purposes.set(key, words(r[1] ?? '').filter((w) => w !== 'nothing beyond the row'));
  }
  return { selectors, roles, purposes };
}

/** The words role `r` loads at `level` (lower levels included) for `purpose`, in table order, each once. */
export function packWords(packs: Packs, role: Role, level: Level, purpose?: Purpose): readonly string[] {
  const row = packs.roles.get(role);
  const out: string[] = [];
  const add = (w: string): void => { if (!out.includes(w)) out.push(w); };
  if (row) for (const lvl of LEVELS.slice(0, LEVELS.indexOf(level) + 1)) for (const w of row.byLevel.get(lvl) ?? []) add(w);
  for (const w of packs.purposes.get(`${role},*`) ?? []) add(w);
  if (purpose) for (const w of packs.purposes.get(`${role},${purpose}`) ?? []) add(w);
  return out;
}

export function neverSees(packs: Packs, role: Role): string {
  return packs.roles.get(role)?.never ?? '';
}
