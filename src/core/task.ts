/**
 * Task states, levels and the transition table (PROCESS.md §4, §5), pure.
 * The table is the plan's; `orient` prints the legal next transitions from
 * it and `gate` evaluates their exit criteria. The table is data: a state or
 * a level is legal from where a row of `TRANSITIONS` lists it, and
 * `legalTransitions` filters those rows. Adding a state or a level breaks no
 * compile-time match; it needs its rows added to the table.
 *
 * @module core
 * @maturity PROTOTYPE
 */

import { headerValue, readHeader, type RecordHeader } from './record.js';

export const STATES = ['proposed', 'specified', 'designed', 'built', 'reviewed', 'verified', 'accepted', 'revise'] as const;
export type State = (typeof STATES)[number];
export const LEVELS = ['D', 'C', 'B', 'A'] as const;
export type Level = (typeof LEVELS)[number];

export function parseState(s: string | undefined): State | undefined {
  const v = s?.trim().toLowerCase();
  return (STATES as readonly string[]).includes(v ?? '') ? (v as State) : undefined;
}
export function parseLevel(s: string | undefined): Level | undefined {
  const v = s?.trim().toUpperCase();
  return (LEVELS as readonly string[]).includes(v ?? '') ? (v as Level) : undefined;
}

export interface Transition {
  readonly from: State;
  readonly to: State;
  /** The exit criterion `gate` checks, as PROCESS.md §5 words it. */
  readonly exit: string;
  readonly levels: readonly Level[];
}

/** PROCESS.md §5, one row per transition. `revise` returns to `built` after the fix. */
export const TRANSITIONS: readonly Transition[] = [
  { from: 'proposed', to: 'specified', levels: ['C', 'B', 'A'], exit: 'task record has acceptance criteria and an HLR link; LLRs exist (C brief, B/A full); B/A: req-verifier Result verified; A: decision records human approval of the LLRs' },
  { from: 'proposed', to: 'built', levels: ['D'], exit: "the builder's test report exists; every claim points at a stored output under verification/outputs/; no change under input/" },
  { from: 'specified', to: 'designed', levels: ['B', 'A'], exit: 'design note with the must-not-change list; challenge and rebuttal records for every listed decision; a decision records human approval of the design' },
  { from: 'specified', to: 'built', levels: ['C'], exit: "the builder's test report exists; every claim points at a stored output under verification/outputs/; no change under input/; candidate recorded" },
  { from: 'designed', to: 'built', levels: ['B', 'A'], exit: "the builder's test report exists; every claim points at a stored output under verification/outputs/; no change under input/; candidate recorded" },
  { from: 'built', to: 'reviewed', levels: ['D', 'C', 'B', 'A'], exit: 'review record for the current candidate with Result approved, independent as the level requires, addressing every impact-set item (D: a sampled note by the manager)' },
  { from: 'reviewed', to: 'verified', levels: ['C', 'B', 'A'], exit: 'verification records for the current candidate with Result verified: trace (C+), req (B+), coverage (B+)' },
  { from: 'reviewed', to: 'accepted', levels: ['D'], exit: 'all gate findings closed or waived' },
  { from: 'verified', to: 'accepted', levels: ['C', 'B', 'A'], exit: 'the human gate the level requires, as a decision record; all gate findings closed or waived' },
  { from: 'built', to: 'revise', levels: ['D', 'C', 'B', 'A'], exit: 'a review or verification record with revise or findings' },
  { from: 'reviewed', to: 'revise', levels: ['C', 'B', 'A'], exit: 'a verification record with findings' },
  { from: 'revise', to: 'built', levels: ['D', 'C', 'B', 'A'], exit: 'the fix is in the tree with a new candidate and a new test report' },
];

export function legalTransitions(state: State, level: Level): readonly Transition[] {
  return TRANSITIONS.filter((t) => t.from === state && t.levels.includes(level));
}

export interface TaskStatus {
  readonly state: State | undefined;
  readonly level: Level | undefined;
  readonly owner: string | undefined;
  readonly builderConversation: string | undefined;
  readonly reviewerConversation: string | undefined;
  /** The `Start commit` line as written (LLR-015); `undefined` when there is none. Whether it is a commit is the tool's to find out. */
  readonly startCommit: string | undefined;
  /**
   * The header has a `Start commit` line with an empty value (`Start commit:` with or without spaces after it). It is
   * read as "not recorded yet", and every tool that meets it says so (T-007, the owner's disposition of R-T-007-1).
   */
  readonly startCommitBlank: boolean;
  readonly header: RecordHeader;
}

/** The key of the task's start commit in `status.md` (LLR-015): the baseline of the reviewer's diff and of the candidate. */
export const START_COMMIT_KEY = 'Start commit';

/** The first words of every tool's warning about a `Start commit` line with an empty value; each tool says what it did. */
export const BLANK_START_COMMIT = 'status.md has a Start commit line with an empty value, read as not recorded';

/**
 * The form of a start commit: the full object name of a commit, 40 (sha1) or 64 (sha256) hexadecimal digits, case
 * ignored. A value of another form is never passed to git (LLR-015); `undefined` for it.
 */
export function startCommitForm(value: string): string | undefined {
  return /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/i.test(value) ? value.toLowerCase() : undefined;
}

/**
 * Is there a `Start commit` line with an empty value among the header lines of `status.md` (the lines before the first
 * blank line, matched as `withStatusLine` matches the line it replaces)? Read from the raw lines: `Start commit:` with nothing after the colon is
 * not a key line for `readHeader`, so the header alone cannot tell this line from an absent one.
 */
export function hasBlankStartCommitLine(text: string): boolean {
  const lines = text.split('\n');
  const end = lines.findIndex((l) => l.trim() === '');
  return lines.slice(0, end < 0 ? lines.length : end).some((l) => /^start commit:\s*$/i.test(l.replace(/\r$/, '')));
}

/** `status.md` read leniently: a missing or unreadable key is `undefined` (printed as `unknown`). */
export function parseStatus(text: string): TaskStatus {
  const h = readHeader(text);
  const conv = (k: string): string | undefined => { const v = headerValue(h, k); return v === undefined || v.toLowerCase() === 'none' ? undefined : v; };
  return { state: parseState(headerValue(h, 'State')), level: parseLevel(headerValue(h, 'Level')), owner: headerValue(h, 'Owner'), builderConversation: conv('Builder conversation'), reviewerConversation: conv('Reviewer conversation'), startCommit: headerValue(h, START_COMMIT_KEY), startCommitBlank: hasBlankStartCommitLine(text), header: h };
}

/**
 * `status.md` with one header line set (PROCESS.md §1: the one record tools rewrite). The line is replaced where
 * the header has the key (any case), added at the end of the header where it has not; the log below is untouched.
 */
export function withStatusLine(text: string, key: string, value: string): string {
  const lines = text.split('\n');
  const end = lines.findIndex((l) => l.trim() === '');
  const headerEnd = end < 0 ? lines.length : end;
  const at = lines.findIndex((l, i) => i < headerEnd && l.toLowerCase().startsWith(`${key.toLowerCase()}:`));
  if (at >= 0) lines[at] = `${key}: ${value}`; else lines.splice(headerEnd, 0, `${key}: ${value}`);
  return lines.join('\n');
}

/** `status.md` with one line added to its transition log (the log only grows). */
export function withLogLine(text: string, line: string): string {
  return `${text.replace(/\n*$/, '')}\n- ${line}\n`;
}

/** The roles of PROCESS.md §3. Variants fixed, operations growing → a closed list. */
export const ROLES = ['manager', 'builder', 'reviewer', 'req-verifier', 'trace-verifier', 'coverage-verifier', 'challenger', 'rebutter', 'bookkeeper'] as const;
export type Role = (typeof ROLES)[number];
export function parseRole(s: string | undefined): Role | undefined {
  return (ROLES as readonly string[]).includes(s ?? '') ? (s as Role) : undefined;
}
export const PURPOSES = ['specify', 'design', 'implement', 'revise', 're-review', 'review', 'verify'] as const;
export type Purpose = (typeof PURPOSES)[number];
export function parsePurpose(s: string | undefined): Purpose | undefined {
  return (PURPOSES as readonly string[]).includes(s ?? '') ? (s as Purpose) : undefined;
}
