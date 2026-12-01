/**
 * Lenient record headers (PROCESS.md §2). A record is Markdown prose that may
 * open with a few `Key: value` lines; the header ends at the first blank line.
 * Case and order do not matter; unknown keys are ignored; a missing key reads as
 * `undefined`, which a tool reports as `unknown` — never as an error.
 *
 * @module core
 * @maturity PROTOTYPE
 */

export type RecordHeader = ReadonlyMap<string, string>;

const KEY_LINE = /^([A-Za-z][A-Za-z0-9 _-]{0,40}):[ \t]+(.*)$/;

/** Keys normalized: lower case, runs of spaces/underscores/hyphens → one space. */
export function normalizeKey(key: string): string {
  return key.trim().toLowerCase().replace(/[\s_-]+/g, ' ');
}

/**
 * The header block: `Key: value` lines from the top until the first blank line.
 * A leading `# title` line and HTML comments are skipped; a line that is not a
 * key line ends the header (prose has begun). Within the header a later
 * duplicate wins. A line the bookkeeper appends (`Filled by bookkeeper …:` then
 * `Key: value`) fills a key the header does not state and never replaces one it does.
 */
export function readHeader(text: string): RecordHeader {
  const out = new Map<string, string>();
  let started = false;
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\r$/, '');
    if (!started && (line.startsWith('#') || line.startsWith('<!--') || line.trim() === '')) continue;
    if (line.trim() === '') break;
    const m = KEY_LINE.exec(line);
    if (!m) break; // prose has begun (or the header is damaged): what follows is not header
    started = true;
    out.set(normalizeKey(m[1] ?? ''), (m[2] ?? '').trim());
  }
  // Lines the bookkeeper appended later in the record, marked as such: they fill a key the
  // record did not state and never replace one it did (a verdict is the role's, PROCESS.md §8).
  // Fenced code is prose: an example of such a block is not a filled line.
  const filled = /^Filled by bookkeeper[^\n]*\n([A-Za-z][A-Za-z0-9 _-]{0,40}):[ \t]+(.*)$/gm;
  for (const m of withoutFences(text).matchAll(filled)) {
    const key = normalizeKey(m[1] ?? '');
    if (!out.has(key)) out.set(key, (m[2] ?? '').trim());
  }
  return out;
}

/**
 * The lines of `text` outside every fenced code block, each with its 1-based line number and without its line end
 * (DDD-003 D-5; R-T-024-1 change 1: a CRLF file reads as its LF form, line for line). CommonMark fences: three or more
 * backticks or tildes, indented by up to three spaces, closed by a fence of the same character at least as long; an
 * unclosed fence runs to the end. The fence lines themselves are left out. One rule for "inside a fence" and for the
 * line end serves the header reader below and `level` (which names lines by number).
 */
export function linesOutsideFences(text: string): { readonly line: number; readonly text: string }[] {
  const out: { line: number; text: string }[] = [];
  let open: { ch: string; len: number } | undefined;
  text.split('\n').map((l) => l.replace(/\r$/, '')).forEach((line, i) => {
    const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (open === undefined) {
      if (m && !(m[1]![0] === '`' && m[2]!.includes('`'))) open = { ch: m[1]![0]!, len: m[1]!.length };
      else out.push({ line: i + 1, text: line });
    } else if (m && m[1]![0] === open.ch && m[1]!.length >= open.len && m[2]!.trim() === '') {
      open = undefined;
    }
  });
  return out;
}

/**
 * The text with every fenced code block removed (their lines are examples, not statements). Indented code blocks
 * never start at column 0, so the column-0 marker scan above cannot read them.
 */
function withoutFences(text: string): string {
  return linesOutsideFences(text).map((l) => l.text).join('\n');
}

/** The value of `key` (any case or spacing), or `undefined` when the record does not say. */
export function headerValue(header: RecordHeader, key: string): string | undefined {
  const v = header.get(normalizeKey(key));
  return v === undefined || v === '' ? undefined : v;
}

/** What a tool prints for a value it could not read. */
export const UNKNOWN = 'unknown';

/** Comma- or whitespace-separated list value (`Files: a, b c`) → items. */
export function headerList(header: RecordHeader, key: string): string[] {
  const v = headerValue(header, key);
  if (v === undefined || v.toLowerCase() === 'none') return [];
  return v.split(/[,\s]+/).map((s) => s.trim()).filter((s) => s.length > 0);
}

const escRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/**
 * Does `text` name `id` as a whole token? `T-9` in "merge of T-9." yes; in `T-90`, `T-9:trace` or `T-9.1` no. An id
 * followed by `:` names it only when white space or the end of the text follows the colon: "T-9: the merge" and
 * "of T-9:" yes, the finding id `T-9:trace` no (the manager's disposition of F-040, LLR-051 correction of 2026-12-01).
 * One rule for every reader of prose ids: the gate (decisions, waivers), `orient` (decisions), `impact` (findings),
 * `level` (decisions), the trace at B and A.
 */
export const textNamesId = (text: string, id: string): boolean => new RegExp(`(?<![\\w:/.-])${escRe(id)}(?![\\w/-]|:(?!\\s|$)|\\.\\w)`).test(text);
