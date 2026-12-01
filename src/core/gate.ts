/**
 * The gate's policy, pure (PROCESS.md §5; LLR-009 … LLR-013). `tools/gate` reads the files and git and hands the
 * facts in; this module decides each check's result, the findings and their severity, and what is unknown. It
 * reads no file and calls no process, so every rule is tested without a repository.
 *
 * A check has one of five results. `unknown` is what a record that could not be read gives: it is listed for the
 * bookkeeper and is never a finding (brief §4). `pending` is evidence a transition the task has not taken yet
 * would need: its absence is not a defect.
 *
 * One rule closes the format class (R-T-004-1, correction 2): a check whose prerequisite key or record cannot be read
 * is `unknown`. An unreadable prerequisite is never taken as proof of absence (a finding) or of success (a pass);
 * findings that follow from readable facts stay findings. Applied to sets (R-T-004-2): where the gate or the trace
 * gathers a set of records by a key, a record whose key cannot be read is a possible member and is always listed
 * `unknown`. A check over every member (each LLR has a test; no builder conversation is the reviewer's; no run window
 * holds an input edit) is then `unknown` unless readable facts already give a finding. A check for some member (an LLR
 * exists; a decision approves; a waiver clears; a run recorded a candidate; a run placed the review) is decided by a
 * readable member when one does it, and is `unknown` otherwise. And one rule closes the judgment class (correction 1): of a
 * task's judging records of one kind, the newest (highest number) that names the current candidate decides.
 *
 * @module core
 * @maturity PROTOTYPE
 */

import { createHash } from 'node:crypto';
import { resolveAssignment } from './assignments.js';
import { sourceName, type CandidateSource } from './candidate.js';
import { impactFileOf, readImpactFile } from './impact.js';
import { compareLevel, firstReason, proposalWord, proposeLevel, type LevelInput } from './level.js';
import { INPUT_DIR } from './layout.js';
import { accountingOf } from './run-record.js';
import { headerList, headerValue, readHeader, textNamesId } from './record.js';
import { BLANK_START_COMMIT, legalTransitions, TRANSITIONS, type Level, type State } from './task.js';
import { depthFindings, depthPassDetail, renderDepthTrace, traceAtDepth, type DepthTrace, type TestLinks, type TraceDepthFacts } from './trace.js';

export type CheckResult = 'pass' | 'finding' | 'unknown' | 'pending' | 'not evaluated';
export type Severity = 'blocking' | 'open';

export interface Check {
  /** Short name: spec, built, evidence, input, trace, review, independence, trace-verification, acceptance, … */
  readonly name: string;
  /** The state whose transition this check is a criterion of. */
  readonly criterionOf: State | 'any';
  readonly result: CheckResult;
  readonly detail: string;
}

export interface Finding {
  /** `<T>:<check>[:<subject>]`: the id a waiver names. */
  readonly id: string;
  readonly severity: Severity;
  readonly text: string;
  /** The waiver file that clears it, when one does. */
  readonly waivedBy?: string;
  /** A waiver whose `Finding` could not be read but whose text names this finding: whether it is waived is unknown. */
  readonly waiverUnknown?: string;
}

export interface UnknownKey { readonly record: string; readonly key: string }

/** A record read with its path; the header is read leniently from `text`. */
export interface RecordText { readonly path: string; readonly text: string }

/** Everything the gate needs, as facts the tool gathered. Absent = the file is not there. */
export interface GateFacts {
  readonly task: string;
  readonly status: RecordText;
  readonly taskRecord: RecordText | undefined;
  /** `process/output/llr/*.md` whose `Task` names this task. */
  readonly llrs: readonly RecordText[];
  /** `process/output/llr/*.md` whose `Task` could not be read: any of them may be this task's. */
  readonly unassignedLlrs: readonly RecordText[];
  /** The files `task.md` names in `Tests`: text, or `undefined` when the file does not exist. */
  readonly tests: ReadonlyMap<string, string | undefined>;
  /**
   * The task's current candidate (LLR-018): the `Candidate` of its newest finished builder run record, or the working
   * tree's (LLR-017) when it has none; `undefined` when it is unknown (`candidateUnknownReason` says why).
   */
  readonly currentCandidate: string | undefined;
  /** Where the current candidate comes from; `undefined` when nothing could be read to say. */
  readonly candidateSource: CandidateSource | undefined;
  /** Why the current candidate is unknown; `undefined` when it is known. */
  readonly candidateUnknownReason: string | undefined;
  /** The line saying the working tree has moved on since the builder run, or that its candidate cannot be computed (LLR-018). */
  readonly treeLine: string | undefined;
  /** The `Start commit` value of `status.md` when it is not a commit of the repository (LLR-015); `undefined` otherwise. */
  readonly unreadableStartCommit: string | undefined;
  /** The working tree's candidate's baseline is `HEAD` because `status.md` has a `Start commit` line with an empty value. */
  readonly blankStartCommit: boolean;
  /** `reviews/R-<T>-<n>.md` and `reviews/V-trace-<T>-<n>.md`. */
  readonly reviews: readonly RecordText[];
  readonly traceVerifications: readonly RecordText[];
  /** `tasks/<T>/runs/*.md`. */
  readonly runs: readonly RecordText[];
  /** `tasks/<T>/runs/*.md` files that are listed but could not be read: each may be any role's run (R-T-026-1 change 1). */
  readonly unreadableRuns: readonly string[];
  readonly report: RecordText | undefined;
  /** Of the evidence paths `reportEvidencePaths` named, the ones that exist. */
  readonly existingEvidence: ReadonlySet<string>;
  /** Files under `process/input/` modified, deleted or renamed by an agent run window or in the tree; `undefined`: git could not tell. */
  readonly inputChanges: readonly InputChange[] | undefined;
  readonly decisions: readonly RecordText[];
  readonly waivers: readonly RecordText[];
  /**
   * `process/verification/trace/<T>-impact.md` (LLR-043): its text, or why it could not be read; `undefined` only when
   * the file is confirmed absent (R-T-025-1, change 2).
   */
  readonly impact?: RecordText | { readonly path: string; readonly unreadable: string } | undefined;
  /** What the `level` check needs beyond `status` and `decisions` (LLR-040, DDD-003 D-2 as corrected by B-T-024-1): always gathered; a failed read is a fact in it. */
  readonly level: LevelInput;
  /** The text of `process/input/assignments.md`; `undefined` when it cannot be read for any reason (LLR-050, DDD-006 D-1). */
  readonly assignments: string | undefined;
  /** What the trace at B and A needs beyond the fields above (LLR-051, DDD-007 D-2): always gathered; a failed read is a fact in it. */
  readonly traceDepth: TraceDepthFacts;
}

export interface InputChange { readonly path: string; readonly how: string }

export interface GateResult {
  readonly task: string;
  readonly state: State | undefined;
  readonly level: Level | undefined;
  readonly candidate: string | undefined;
  /** `builder run <id>` or `working tree` (LLR-018); `undefined` when nothing could be read to say. */
  readonly candidateSource: string | undefined;
  /** The moved-tree line (LLR-018): neither a finding, a warning nor an unknown key. */
  readonly treeLine: string | undefined;
  readonly checks: readonly Check[];
  readonly findings: readonly Finding[];
  readonly unknown: readonly UnknownKey[];
  readonly stale: readonly string[];
  readonly next: readonly string[];
  /** What a session must see although it is neither a finding nor an unknown key (a blank `Start commit` line). */
  readonly warnings: readonly string[];
}

// ---------------------------------------------------------------- the path of states at a level

/** The forward path of PROCESS.md §5 at `level`: proposed → … → accepted (no revise). */
export function pathAt(level: Level): State[] {
  const path: State[] = ['proposed'];
  for (;;) {
    const from = path[path.length - 1]!;
    const t = TRANSITIONS.find((x) => x.from === from && x.to !== 'revise' && x.levels.includes(level));
    if (t === undefined) return path;
    path.push(t.to);
  }
}

/** Has a task in `state` taken the transition into `target` at `level`? `revise` stands at `built`. */
export function reached(state: State, target: State, level: Level): boolean {
  const path = pathAt(level);
  const at = path.indexOf(state === 'revise' ? 'built' : state);
  const t = path.indexOf(target);
  return at >= 0 && t >= 0 && t <= at;
}

// ---------------------------------------------------------------- small readers

const idOf = (path: string): string => (path.split('/').pop() ?? path).replace(/\.md$/, '');
/** The number a record's file name ends with (`R-T-9-10.md` → 10): the newest of a kind is the highest. */
const recordNumber = (path: string): number => Number(/-(\d+)\.md$/.exec(path)?.[1] ?? Number.NaN);
/** The verdict word of a `Result` value: its first word, lower case (`Approved.` → `approved`). */
const resultWord = (v: string | undefined): string | undefined => /^[a-z]+/.exec((v ?? '').trim().toLowerCase())?.[0];
const llrIdOf = (path: string): string => /^(LLR-\d+)/.exec(path.split('/').pop() ?? '')?.[1] ?? idOf(path);

/** The id a run record's `Conversation` line names (`fresh <id>`, `continued <id>`); `undefined` when unreadable or `unknown`. */
export function conversationId(value: string | undefined): string | undefined {
  const m = /^(?:fresh|continued)\s+(\S+)\s*$/i.exec(value ?? '');
  return m && m[1]!.toLowerCase() !== 'unknown' ? m[1] : undefined;
}

/** The review path a run record says it placed (the note `run-role` writes), or `undefined`. */
export function placedRecord(runText: string): string | undefined {
  return /written, unchanged, to (\S+?)\.?$/m.exec(runText)?.[1];
}

const KEY_LINE = /^[A-Za-z][A-Za-z0-9 _-]{0,40}:[ \t]+/;

/** Does the task record hold prose (its acceptance criteria) beyond the title and the header lines? */
function hasAcceptanceProse(text: string): boolean {
  const lines = text.split('\n');
  let i = 0; let started = false;
  for (; i < lines.length; i++) {
    const l = lines[i]!.trim();
    if (!started && (l === '' || l.startsWith('#') || l.startsWith('<!--'))) continue;
    if (l === '' || !KEY_LINE.test(l)) break;
    started = true;
  }
  return lines.slice(i).some((l) => l.trim() !== '' && !l.trim().startsWith('#'));
}

const OUTPUTS = 'process/verification/outputs/';
const FULL_PATH = /process\/verification\/outputs\/[^\s`'"|()<>\]\[]+/g;
/**
 * A backticked `name.txt`: bare or after exactly `…/` or `.../` (LLR-025), read under this task's folder; or after
 * `outputs/<folder>/` (LLR-029), read under that folder. The folder and the name have no `/`, backtick or space.
 */
const BARE_TXT = /`(?:…\/|\.\.\.\/|outputs\/([^`/\s]+)\/)?([^`/\s]+\.txt)`/g;
const trimPath = (p: string): string => p.replace(/[.,;:]+$/, '');
/** Full output paths a text names; a path ending in `/` names a folder, which is not a stored output. */
const fullPaths = (text: string): string[] => [...text.matchAll(FULL_PATH)].map((m) => trimPath(m[0])).filter((p) => !p.endsWith('/'));

/**
 * Evidence a line of the report names: full paths under `verification/outputs/`; backticked `*.txt` names, bare or
 * as `…/name.txt`, read under `outputs/<task>/`; and backticked `outputs/<folder>/name.txt`, read under that folder.
 */
export function lineEvidence(line: string, task: string): string[] {
  const out = fullPaths(line);
  for (const m of line.matchAll(BARE_TXT)) out.push(`${OUTPUTS}${m[1] ?? task}/${m[2]}`);
  return [...new Set(out)];
}

/** A line that begins a list item: optional indentation, then `-`, `*`, `+`, or digits and `.` or `)`, then a space. */
const LIST_ITEM = /^([ \t]*)(?:[-*+]|\d+[.)])[ \t]/;
/** A blank line, a heading or a table row ends a list item or a paragraph (LLR-028). */
const isStopLine = (line: string): boolean => { const t = line.trim(); return t === '' || t.startsWith('#') || t.startsWith('|'); };
const indentOf = (line: string): number => /^[ \t]*/.exec(line)![0].length;

/**
 * The block of report line `i` (LLR-028), as the indices of its first and last line: a table row (or a heading)
 * alone; otherwise the list item or paragraph the line is in. Upward to the nearest line that begins a list item, or
 * to the line after a stop line; downward to the line before a stop line or before a list item at the same or smaller
 * indentation as the block's first line. Sub-items stay in the block.
 */
function claimBlock(lines: readonly string[], i: number): { first: number; last: number } {
  if (isStopLine(lines[i]!)) return { first: i, last: i };
  let first = i;
  while (!LIST_ITEM.test(lines[first]!) && first > 0 && !isStopLine(lines[first - 1]!)) first--;
  const indent = indentOf(lines[first]!);
  let last = i;
  while (last + 1 < lines.length && !isStopLine(lines[last + 1]!)) {
    const item = LIST_ITEM.exec(lines[last + 1]!);
    if (item && item[1]!.length <= indent) break;
    last++;
  }
  return { first, last };
}

/** Every evidence path the report names, for the tool to look up. */
export function reportEvidencePaths(report: string, task: string): string[] {
  return [...new Set(report.split('\n').flatMap((l) => lineEvidence(l, task)))];
}

const LABEL = /\b(EXECUTED|OBSERVED|INFERRED|NOT RUN)\b/;

/** `gate <T> [human] merge approved` among the rules of a `Rules` value (separated by `;` or `,`). */
export function approvesMerge(rules: string | undefined, task: string): boolean {
  const esc = task.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = new RegExp(`^gate\\s+${esc}\\s+(human\\s+)?merge\\s+approved$`, 'i');
  return (rules ?? '').split(/[;,]/).some((r) => rule.test(r.trim()));
}

/** `gate <T> human review approved` among the rules of a `Rules` value (separated by `;` or `,`): the human owner at A (LLR-049). */
export function approvesHumanReview(rules: string | undefined, task: string): boolean {
  const esc = task.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = new RegExp(`^gate\\s+${esc}\\s+human\\s+review\\s+approved$`, 'i');
  return (rules ?? '').split(/[;,]/).some((r) => rule.test(r.trim()));
}

/** One half of the `independence` check before it is reported (DDD-006 D-3). */
interface Half { readonly result: CheckResult; readonly detail: string }

// ---------------------------------------------------------------- the gate

/** The B/A checks this gate does not implement yet; listed, never a finding. */
const NOT_YET_BA = ['req-verifier record', 'coverage of changed lines', 'design note', 'challenge and rebuttal', 'config parity', 'failure modes'];

export function evaluateGate(f: GateFacts): GateResult {
  const T = f.task;
  const checks: Check[] = [];
  const raw: Omit<Finding, 'waivedBy'>[] = [];
  const unknown: UnknownKey[] = [];
  const stale: string[] = [];
  // The warning names what it concerns: the current candidate when that is the tree's, the tree only when a builder run recorded it (LLR-018).
  const baselineOf = f.candidateSource?.kind === 'builder run' ? "the working tree's candidate's" : "the current candidate's";
  const warnings: string[] = f.blankStartCommit ? [`${BLANK_START_COMMIT} (${f.status.path}): ${baselineOf} baseline is HEAD`] : [];
  const about = { candidate: f.currentCandidate, candidateSource: f.candidateSource === undefined ? undefined : sourceName(f.candidateSource), treeLine: f.treeLine };
  const status = readHeader(f.status.text);
  const state = (headerValue(status, 'State') ?? '').toLowerCase() as State;
  const level = (headerValue(status, 'Level') ?? '').toUpperCase() as Level;
  const validState = TRANSITIONS.some((t) => t.from === state || t.to === state);
  const validLevel = ['D', 'C', 'B', 'A'].includes(level);
  if (!validState) unknown.push({ record: f.status.path, key: 'State' });
  if (!validLevel) unknown.push({ record: f.status.path, key: 'Level' });
  if (!validState || !validLevel) {
    return { task: T, state: validState ? state : undefined, level: validLevel ? level : undefined, ...about, checks: [{ name: 'all', criterionOf: 'any', result: 'unknown', detail: 'State or Level could not be read: nothing is evaluated' }], findings: [], unknown, stale, next: [], warnings };
  }

  const has = (target: State): boolean => reached(state, target, level);
  const sev = (target: State): Severity => (has(target) ? 'blocking' : 'open');
  const check = (name: string, criterionOf: State | 'any', result: CheckResult, detail: string): void => { checks.push({ name, criterionOf, result, detail }); };
  const find = (id: string, target: State | 'any', text: string): void => { raw.push({ id: `${T}:${id}`, severity: target === 'any' ? 'open' : sev(target), text }); };
  const C_PLUS = level !== 'D';

  const taskHeader = f.taskRecord ? readHeader(f.taskRecord.text) : undefined;
  const taskPath = f.taskRecord?.path ?? `process/output/tasks/${T}/task.md`;
  const head = (r: RecordText): ReturnType<typeof readHeader> => readHeader(r.text);
  const roleOf = (r: RecordText): string | undefined => headerValue(head(r), 'Role')?.toLowerCase();
  if (f.taskRecord && taskHeader && headerValue(taskHeader, 'Files') === undefined) unknown.push({ record: taskPath, key: 'Files' });
  if (f.unreadableStartCommit !== undefined) unknown.push({ record: f.status.path, key: 'Start commit' });
  const candidateUnknownWhy = f.candidateUnknownReason ?? 'the candidate could not be computed';
  const llrsUnknown = f.llrs.length === 0 && f.unassignedLlrs.length > 0;
  // Possible members of the task's LLR set: listed always, whether or not readable members exist (R-T-004-2).
  for (const r of f.unassignedLlrs) unknown.push({ record: r.path, key: 'Task' });

  // ---- proposed → specified (C, B, A): acceptance criteria, an HLR link, LLRs
  if (C_PLUS) {
    const missing: { id: string; what: string }[] = [];
    const notRead: string[] = [];
    if (!f.taskRecord || !hasAcceptanceProse(f.taskRecord.text)) missing.push({ id: 'acceptance', what: 'acceptance criteria in task.md' });
    if (taskHeader && headerValue(taskHeader, 'HLR') === undefined) { unknown.push({ record: taskPath, key: 'HLR' }); notRead.push('the HLR link'); }
    if (llrsUnknown) notRead.push('the task\'s LLRs (LLR files without a readable Task)');
    else if (f.llrs.length === 0) missing.push({ id: 'llrs', what: 'an LLR whose Task is this task' });
    const missingText = missing.map((m) => m.what).join('; ');
    if (missing.length > 0 && has('specified')) { for (const m of missing) find(`specified:${m.id}`, 'specified', `state ${state} without ${m.what}`); check('spec', 'specified', 'finding', `missing: ${missingText}`); }
    else if (missing.length > 0) check('spec', 'specified', 'pending', `not yet: ${missingText}`);
    else if (notRead.length > 0) check('spec', 'specified', 'unknown', `could not be read: ${notRead.join('; ')}`);
    else check('spec', 'specified', 'pass', `${f.llrs.length} LLR(s): ${f.llrs.map((r) => llrIdOf(r.path)).join(', ')}`);
  }

  // ---- → built: the test report, a recorded candidate, every claim on a stored output
  const roleless = f.runs.filter((r) => roleOf(r) === undefined);
  for (const r of roleless) unknown.push({ record: r.path, key: 'Role' });
  const builderRuns = f.runs.filter((r) => roleOf(r) === 'builder');
  // A finished builder run always carries a Candidate (run-role writes it at the end): one that does not was not read.
  const builderNoCandidate = builderRuns.filter((r) => headerValue(head(r), 'Ended') !== undefined && headerValue(head(r), 'Candidate') === undefined);
  for (const r of builderNoCandidate) unknown.push({ record: r.path, key: 'Candidate' });
  const recordedCandidate = [...builderRuns].reverse().map((r) => headerValue(head(r), 'Candidate')).find((c) => c !== undefined)
    ?? (f.report ? headerValue(head(f.report), 'Candidate') : undefined);
  if (!f.report) {
    if (has('built')) { find('built:report', 'built', `state ${state} without the builder's test report (build-progress.md)`); check('report', 'built', 'finding', 'no build-progress.md'); }
    else check('report', 'built', 'pending', 'no test report yet');
  } else check('report', 'built', 'pass', f.report.path);
  if (C_PLUS) {
    if (recordedCandidate !== undefined) check('candidate recorded', 'built', 'pass', recordedCandidate);
    else if (roleless.length > 0 || builderNoCandidate.length > 0) check('candidate recorded', 'built', 'unknown', 'a run record that may carry it could not be read');
    else if (has('built')) { find('built:candidate', 'built', `state ${state} without a recorded candidate (builder run record or report)`); check('candidate recorded', 'built', 'finding', 'none recorded'); }
    else check('candidate recorded', 'built', 'pending', 'none recorded yet');
  }

  if (f.report) {
    const lines = f.report.text.split('\n');
    const labeled = lines.some((l) => LABEL.test(l));
    const bad: string[] = [];
    lines.forEach((line, i) => {
      if (!/\bEXECUTED\b/.test(line)) return;
      const { first, last } = claimBlock(lines, i);
      const ev = [...new Set(lines.slice(first, last + 1).flatMap((l) => lineEvidence(l, T)))];
      if (!ev.some((p) => f.existingEvidence.has(p))) { bad.push(`line ${i + 1}`); find(`evidence:line-${i + 1}`, 'built', `report line ${i + 1} claims EXECUTED with no stored output that exists${ev.length > 0 ? ` (named: ${ev.join(', ')})` : ''}: ${line.trim().slice(0, 160)}`); }
    });
    for (const p of new Set(fullPaths(f.report.text))) {
      if (!f.existingEvidence.has(p)) { bad.push(p); find(`evidence:${p}`, 'built', `the report names ${p}, which does not exist`); }
    }
    if (!labeled) { unknown.push({ record: f.report.path, key: 'evidence labels (EXECUTED / OBSERVED / INFERRED / NOT RUN)' }); check('evidence', 'built', 'unknown', 'the report labels no claim'); }
    else check('evidence', 'built', bad.length > 0 ? 'finding' : 'pass', bad.length > 0 ? `without a stored output: ${bad.join(', ')}` : 'every EXECUTED claim names a stored output that exists');
  } else check('evidence', 'built', has('built') ? 'finding' : 'pending', 'no report');

  // ---- no agent edit under process/input/ (a defect whenever it is seen). A run with no readable Started has a
  // window nobody could search: with no finding from the other windows, the check is unknown, not a pass.
  const windowless = f.runs.filter((r) => headerValue(head(r), 'Started') === undefined);
  for (const r of windowless) unknown.push({ record: r.path, key: 'Started' });
  if (f.inputChanges === undefined) check('input', 'built', 'unknown', 'git could not list the changes under process/input/');
  else {
    const seen = new Set<string>();
    for (const c of f.inputChanges) { if (seen.has(c.path)) continue; seen.add(c.path); find(`input:${c.path}`, 'built', `${c.path} ${c.how}`); }
    if (seen.size > 0) check('input', 'built', 'finding', [...seen].join(', '));
    else if (windowless.length > 0) check('input', 'built', 'unknown', `no change seen, but ${windowless.length} run record(s) give no readable Started`);
    else check('input', 'built', 'pass', 'no file under process/input/ modified, deleted or renamed');
  }

  // ---- task → test trace (C+), from built on
  const tl = traceLinks(f);
  if (!C_PLUS) check('trace', 'verified', 'not evaluated', 'not required at level D');
  else if ((level === 'B' || level === 'A') && !has('built')) check('trace', 'verified', 'pending', 'evaluated from built on');
  else if (level === 'B' || level === 'A') {
    // LLR-051 … LLR-053 (DDD-007 D-5): LLR-011's findings, then the depth's; the C block below stays as it was.
    const before = raw.length;
    const why: string[] = [];
    const dt = depthTraceOf(f, level);
    if (tl.tests === undefined) { if (f.taskRecord) unknown.push({ record: taskPath, key: 'Tests' }); why.push('Tests could not be read'); }
    else {
      for (const p of tl.missingTests) find(`trace:missing:${p}`, 'verified', `${p} is listed in Tests and does not exist`);
      if (tl.tests.length - tl.missingTests.length === 0) find('trace:task', 'verified', 'Tests names no test file that exists: the task has no test');
      // LLR-011's finding, on the depth's test step: the row and the finding come from one link set
      for (const r of dt.llrRows) if (r.testStep.kind === 'missing') find(`trace:${r.id}`, 'verified', `${r.id} is named by no test file listed in Tests`);
    }
    unknown.push(...dt.unknownKeys);
    const df = depthFindings(dt);
    for (const x of df.findings) find(x.id, 'verified', x.text);
    why.push(...df.unknown);
    if (raw.length > before) check('trace', 'verified', 'finding', depthPassDetail(dt));
    else if (why.length > 0) check('trace', 'verified', 'unknown', why.join('; '));
    else check('trace', 'verified', 'pass', depthPassDetail(dt));
  }
  else if (!has('built')) check('trace', 'verified', 'pending', 'evaluated from built on');
  else if (tl.tests === undefined) { if (f.taskRecord) unknown.push({ record: taskPath, key: 'Tests' }); check('trace', 'verified', 'unknown', 'Tests could not be read'); }
  else {
    const before = raw.length;
    for (const p of tl.missingTests) find(`trace:missing:${p}`, 'verified', `${p} is listed in Tests and does not exist`);
    if (tl.tests.length - tl.missingTests.length === 0) find('trace:task', 'verified', 'Tests names no test file that exists: the task has no test');
    for (const l of tl.llrs) if (l.tests.length === 0) find(`trace:${l.id}`, 'verified', `${l.id} is named by no test file listed in Tests`);
    if (raw.length > before) check('trace', 'verified', 'finding', tl.llrs.map((l) => `${l.id} → ${l.tests.join(', ') || 'none'}`).join('; ') || 'no LLR');
    // "every LLR has a test" over a set with possible members it could not read: unknown, never a pass
    else if (tl.unassigned.length > 0) check('trace', 'verified', 'unknown', `the LLR set is incomplete: ${tl.unassigned.map((u) => u.id).join(', ')} give no readable Task and may be this task's`);
    else check('trace', 'verified', 'pass', tl.llrs.map((l) => `${l.id} → ${l.tests.join(', ')}`).join('; ') || 'no LLR');
  }

  // ---- judging records: of one kind, the newest that names the current candidate decides (correction 1)
  const judged = (records: readonly RecordText[], success: string, known: readonly string[], name: string, target: State): RecordText | undefined => {
    if (f.currentCandidate === undefined) { check(name, target, 'unknown', `the current candidate is unknown: ${candidateUnknownWhy}`); return undefined; }
    let decider: { r: RecordText; word: string | undefined } | undefined;
    for (const r of [...records].sort((a, b) => recordNumber(b.path) - recordNumber(a.path))) {
      const h = head(r);
      const cand = headerValue(h, 'Candidate');
      if (cand !== undefined && cand !== f.currentCandidate) { stale.push(`${r.path} (names ${cand})`); continue; }
      if (decider !== undefined) continue; // an older record: superseded by the newest
      const word = resultWord(headerValue(h, 'Result'));
      if (cand === undefined) unknown.push({ record: r.path, key: 'Candidate' });
      if (word === undefined || !known.includes(word)) unknown.push({ record: r.path, key: 'Result' });
      decider = { r, word: cand === undefined || word === undefined || !known.includes(word) ? undefined : word };
    }
    if (decider && decider.word === success) { check(name, target, 'pass', `${decider.r.path}: Result ${success}, current candidate, newest`); return decider.r; }
    if (decider && decider.word === undefined) { check(name, target, 'unknown', `${decider.r.path}, the newest, has no readable Result or Candidate`); return undefined; }
    const why = decider ? `the newest for the current candidate, ${decider.r.path}, reads ${decider.word}` : 'none for the current candidate';
    if (has(target)) { find(`${target}:${name}`, target, `state ${state} without a ${name} record with Result ${success} for the current candidate (${why})`); check(name, target, 'finding', why); }
    else check(name, target, 'pending', why);
    return undefined;
  };
  const approved = judged(f.reviews, 'approved', ['approved', 'revise', 'escalate'], 'review', 'reviewed');

  /**
   * LLR-045. The order of the cases is the LLR's; the digest comparison of its correction comes before any pass, the
   * `Items: 0` pass included: when the gate knows the review saw another impact file, or none, the check is `unknown`.
   */
  function impactSetCheck(): void {
    const name = 'impact set';
    if (!C_PLUS) { check(name, 'reviewed', 'not evaluated', "the reviewer's pack holds no impact set at level D"); return; }
    if (f.currentCandidate === undefined) { check(name, 'reviewed', 'unknown', `the current candidate is unknown: ${candidateUnknownWhy}`); return; }
    if (!approved) { check(name, 'reviewed', 'not evaluated', 'no approved review for the current candidate'); return; }
    const path = impactFileOf(T);
    if (f.impact === undefined) {
      find(name, 'reviewed', `no impact set for the current candidate (${path} absent): ${approved.path} cannot be shown to address it`);
      check(name, 'reviewed', 'finding', `${path} absent`); return;
    }
    if (!('text' in f.impact)) { check(name, 'reviewed', 'unknown', `${path} could not be read (${f.impact.unreadable})`); return; }
    const impact = f.impact;
    const file = readImpactFile(impact.text);
    const named = headerValue(head(impact), 'Candidate');
    if (file.candidate === undefined) { unknown.push({ record: path, key: 'Candidate' }); check(name, 'reviewed', 'unknown', `${path} gives no readable Candidate`); return; }
    if (file.candidate !== f.currentCandidate) {
      stale.push(`${path} (names ${named})`);
      find(name, 'reviewed', `no impact set for the current candidate (${path} names ${file.candidate}): ${approved.path} cannot be shown to address it`);
      check(name, 'reviewed', 'finding', `${path} names another candidate`); return;
    }
    if (file.items === undefined) { unknown.push({ record: path, key: 'Items' }); check(name, 'reviewed', 'unknown', `${path} gives no readable Items`); return; }
    if (file.items === 'unknown') { check(name, 'reviewed', 'unknown', `the impact set is unknown: ${file.unknownReason ?? 'the file gives no reason'}`); return; }
    if (file.ids.length !== file.items) { unknown.push({ record: path, key: 'Items' }); check(name, 'reviewed', 'unknown', `${path} says Items: ${file.items} and holds ${file.ids.length} item line(s)`); return; }
    // R-T-025-1, change 1: an id names one item only when the ids run I-1 … I-N, each once (LLR-043). A repeated, missing
    // or out-of-order number makes the list unreadable as written: unknown, never a pass or a finding against the review.
    const wrong = file.ids.findIndex((it, i) => it.n !== i + 1);
    if (wrong >= 0) { unknown.push({ record: path, key: 'Items' }); check(name, 'reviewed', 'unknown', `${path}: item line ${wrong + 1} is numbered I-${file.ids[wrong]!.n}; the ids do not run I-1 … I-${file.items} one to one`); return; }
    // Which impact file the deciding review's run read (the correction of LLR-045): from its accounting block.
    const placer = f.runs.find((run) => placedRecord(run.text) === approved.path);
    const accounting = placer !== undefined ? accountingOf(placer.text) : undefined;
    if (placer !== undefined && accounting !== undefined) {
      const rows = accounting.split('\n').map((r) => r.split(',')).filter((cells) => cells[3] === 'impact');
      const rid = idOf(placer.path);
      if (rows.length === 0) { check(name, 'reviewed', 'unknown', `the deciding review's run ${rid} was given no impact set`); return; }
      const read = rows[rows.length - 1]![rows[rows.length - 1]!.length - 1] ?? '';
      const now = createHash('sha256').update(impact.text).digest('hex');
      if (read !== now) { check(name, 'reviewed', 'unknown', `the deciding review's run ${rid} read another impact file (sha256 ${read}; now ${now}): whether it names every item of the current one cannot be told; run the reviewer again`); return; }
    }
    if (file.items === 0) { check(name, 'reviewed', 'pass', 'the impact set has no item'); return; }
    const reviewNames = idsNamedBy(approved.text);
    const missing = file.ids.filter((it) => !reviewNames(it.n));
    if (missing.length === 0) { check(name, 'reviewed', 'pass', `${approved.path} names all ${file.items} items of ${path}`); return; }
    for (const it of missing) find(`${name}:I-${it.n}`, 'reviewed', `${approved.path} does not name impact-set item I-${it.n} (${it.line})`);
    check(name, 'reviewed', 'finding', `not named by ${approved.path}: ${missing.map((it) => `I-${it.n}`).join(', ')}`);
  }

  // ---- independence (C+: a separate session; B, A: another model, LLR-048; A: a human owner, LLR-049) of the review that decides
  // The rule of R-T-026-1 (its three changes are one class): at B and A, every run or decision input the rules could not
  // read (a run file, or a Role, Model, Conversation or Rules that is missing or reads `unknown`) is listed first, whatever
  // the verdict. Then a readable fact gives a finding; otherwise an unread input, or no builder model at all, gives
  // `unknown`; only then `pass`. At C the reading and the results are unchanged (LLR-048 P-1).
  const BA = level === 'B' || level === 'A';
  /** A run record's `Model`, trimmed, as written; `undefined` when missing, empty or `unknown` (LLR-048). */
  const modelText = (r: RecordText): string | undefined => { const m = headerValue(head(r), 'Model')?.trim(); return m === undefined || m === '' || m.toLowerCase() === 'unknown' ? undefined : m; };
  /** The model compared: without the provider, without case (LLR-048). */
  const modelOf = (r: RecordText): string | undefined => modelText(r)?.toLowerCase();
  /** A run's role for this check: at B and A, `Role: unknown` is not a role (R-T-026-1 change 2). */
  const roleAt = (r: RecordText): string | undefined => { const v = roleOf(r); return BA && v === 'unknown' ? undefined : v; };
  /** The task's builder runs, newest first by the number in the file name (DDD-006 D-2). */
  const buildersNewestFirst = [...builderRuns].sort((a, b) => recordNumber(b.path) - recordNumber(a.path));
  /** B and A: every run input that cannot be read, listed whatever the verdict (R-T-026-1 changes 1 to 3). */
  const listRunEvidence = (placer: RecordText | undefined): void => {
    for (const path of f.unreadableRuns) unknown.push({ record: path, key: '(file could not be read)' });
    for (const r of f.runs) if (roleOf(r) === 'unknown') unknown.push({ record: r.path, key: 'Role' });
    for (const r of builderRuns) if (modelOf(r) === undefined) unknown.push({ record: r.path, key: 'Model' });
    if (placer && modelOf(placer) === undefined) unknown.push({ record: placer.path, key: 'Model' });
    if (placer && conversationId(headerValue(head(placer), 'Conversation')) === undefined) unknown.push({ record: placer.path, key: 'Conversation' });
  };
  if (!C_PLUS) check('independence', 'reviewed', 'not evaluated', 'not required at level D (a sampled note counts)');
  else if (f.currentCandidate === undefined) check('independence', 'reviewed', 'unknown', `the current candidate is unknown: ${candidateUnknownWhy}`);
  else if (!approved) check('independence', 'reviewed', 'not evaluated', 'no approved review for the current candidate');
  else {
    const rid = idOf(approved.path);
    const placer = f.runs.find((run) => placedRecord(run.text) === approved.path);
    const builderIds = new Set<string>(builderRuns.map((r) => conversationId(headerValue(head(r), 'Conversation'))).filter((x): x is string => x !== undefined));
    const statusBuilder = headerValue(status, 'Builder conversation');
    if (statusBuilder && statusBuilder.toLowerCase() !== 'none') builderIds.add(statusBuilder);
    if (BA) {
      listRunEvidence(placer);
      // R-T-026-2 change 2: a builder conversation that cannot be read is listed also when no run placed the review.
      for (const r of builderRuns) if (conversationId(headerValue(head(r), 'Conversation')) === undefined) unknown.push({ record: r.path, key: 'Conversation' });
    }
    // The reviewer half (LLR-010 at C; LLR-048 at B and A). Its findings are made here; its result is reported below.
    const reviewerHalf = ((): Half => {
      if (!placer) {
        // A reviewer run that did not finish may have placed it before its record was finished (ledger, correction 10).
        const unfinished = f.runs.filter((r) => (roleAt(r) === undefined || roleAt(r) === 'reviewer') && headerValue(head(r), 'Ended') === undefined);
        if (unfinished.length > 0) return { result: 'unknown', detail: `no finished run record placed ${approved.path}; ${unfinished.map((r) => r.path).join(', ')} did not finish and may have` };
        // R-T-026-2 change 1: at B and A, a run file that could not be read may be the one that placed the review.
        if (BA && f.unreadableRuns.length > 0) return { result: 'unknown', detail: `no readable run record placed ${approved.path}; ${f.unreadableRuns.join(', ')} could not be read and may have` };
        find(`independence:${rid}`, 'reviewed', `independence not shown: no run record placed ${approved.path}`);
        return { result: 'finding', detail: `${rid}: not shown` };
      }
      const role = roleAt(placer);
      const conv = conversationId(headerValue(head(placer), 'Conversation'));
      // Builder runs whose conversation cannot be read, and runs whose role cannot be read, may hide a builder conversation.
      const unclear = f.runs.filter((r) => r !== placer && (roleAt(r) === undefined || (roleAt(r) === 'builder' && conversationId(headerValue(head(r), 'Conversation')) === undefined)));
      for (const r of unclear) if (roleAt(r) === 'builder') unknown.push({ record: r.path, key: 'Conversation' });
      const placerModel = modelOf(placer);
      const builderNoModel = BA ? builderRuns.filter((r) => modelOf(r) === undefined) : [];
      const sameModel = BA && placerModel !== undefined ? buildersNewestFirst.find((r) => modelOf(r) === placerModel) : undefined;
      if (role !== undefined && role !== 'reviewer') { find(`independence:${rid}`, 'reviewed', `self-review: ${approved.path} was placed by a ${role} run (${placer.path})`); return { result: 'finding', detail: `${rid}: placed by ${role}` }; }
      if (conv !== undefined && builderIds.has(conv)) { find(`independence:${rid}`, 'reviewed', `self-review: ${placer.path} ran in conversation ${conv}, a builder conversation of ${T}`); return { result: 'finding', detail: `${rid}: builder conversation` }; }
      if (sameModel) {
        const provider = headerValue(head(placer), 'Provider') ?? 'unknown';
        find(`independence:${rid}`, 'reviewed', `same model: ${idOf(placer.path)} ran ${provider}/${modelText(placer)}, the model of builder run ${idOf(sameModel.path)} of ${T}; level ${level} needs a reviewer on another model, or a human review shown by a waiver of this finding`);
        return { result: 'finding', detail: `${rid}: same model ${modelText(placer)} as ${idOf(sameModel.path)}` };
      }
      if (role === undefined || conv === undefined) { if (conv === undefined) unknown.push({ record: placer.path, key: 'Conversation' }); return { result: 'unknown', detail: `${placer.path}: ${role === undefined ? 'Role' : 'Conversation'} could not be read` }; }
      if (BA && placerModel === undefined) return { result: 'unknown', detail: `${placer.path}: Model could not be read` };
      if (builderNoModel.length > 0) return { result: 'unknown', detail: `${rid}: ${builderNoModel.map((r) => r.path).join(', ')} give no readable Model` };
      if (BA && f.unreadableRuns.length > 0) return { result: 'unknown', detail: `${rid}: ${f.unreadableRuns.join(', ')} could not be read; each may be a builder run of ${T}` };
      if (BA && builderRuns.length === 0) return { result: 'unknown', detail: `${rid}: no builder run of ${T} gives a model to compare` };
      if (unclear.length > 0) return { result: 'unknown', detail: `${rid}: conversation ${conv}; ${unclear.map((r) => r.path).join(', ')} give no readable role or builder conversation` };
      return { result: 'pass', detail: BA ? `${rid}: separate session ${conv}; model ${modelText(placer)}, used by no builder run of ${T}` : `${rid}: separate session ${conv}` };
    })();
    if (level !== 'A') check('independence', 'reviewed', reviewerHalf.result, reviewerHalf.detail);
    else {
      // The owner half (LLR-049 and its correction): a human decision owns the review; both halves are always evaluated.
      // A `Rules` that reads `unknown` is not a rule (R-T-026-1 change 2).
      const rulesOf = (d: RecordText): string | undefined => { const v = headerValue(head(d), 'Rules'); return v === undefined || v.trim().toLowerCase() === 'unknown' ? undefined : v; };
      const owner = f.decisions.find((d) => approvesHumanReview(rulesOf(d), T));
      const unreadable = f.decisions.filter((d) => rulesOf(d) === undefined && textNamesId(d.text, T));
      for (const d of unreadable) unknown.push({ record: d.path, key: 'Rules' });
      const rule = `gate ${T} human review approved`;
      let ownerHalf: Half;
      if (owner) ownerHalf = { result: 'pass', detail: owner.path };
      else if (unreadable.length > 0) ownerHalf = { result: 'unknown', detail: `${unreadable.map((d) => d.path).join(', ')} name ${T} and give no readable Rules` };
      else if (has('reviewed')) {
        find('independence:human owner', 'reviewed', `level A needs a human owner of the review: no decision whose Rules hold "${rule}"`);
        ownerHalf = { result: 'finding', detail: `no decision whose Rules hold "${rule}"` };
      } else ownerHalf = { result: 'pending', detail: `a human decision "Rules: ${rule}"` };
      const strength: readonly CheckResult[] = ['finding', 'unknown', 'pending', 'pass'];
      const result = strength.find((r) => r === reviewerHalf.result || r === ownerHalf.result) ?? reviewerHalf.result;
      check('independence', 'reviewed', result, `${reviewerHalf.detail}; human owner: ${ownerHalf.detail}`);
    }
  }

  // ---- the reviewer's assignment (LLR-050 and its correction): at B and A, before an approved deciding review, a warning
  // when assignments.md assigns the reviewer a model a builder run of the task used. Never a finding, never a result.
  if (BA && f.currentCandidate !== undefined && !approved) {
    const assigned = f.assignments === undefined ? undefined : resolveAssignment(f.assignments, 'reviewer');
    listRunEvidence(undefined);
    if (assigned === undefined || assigned.kind === 'unassigned') unknown.push({ record: `${INPUT_DIR}/assignments.md`, key: 'reviewer (Default column)' });
    else {
      const used = buildersNewestFirst.find((r) => modelOf(r) === assigned.model.trim().toLowerCase());
      if (used) warnings.push(`assignments.md assigns the reviewer ${assigned.provider} / ${assigned.model} (Default column), the model of builder run ${idOf(used.path)} of ${T}: at level ${level} a review by that assignment gives a same-model finding; run the reviewer with another --assignment column, or have a human review`);
    }
  }

  // ---- impact set (LLR-045 and its correction): the approved review names every item of the impact set it was given
  impactSetCheck();

  if (C_PLUS) judged(f.traceVerifications, 'verified', ['verified', 'findings'], 'trace-verification', 'verified');

  // ---- → accepted: the human gate the level requires. A decision whose Rules cannot be read and whose text names
  // the task may be the approval: unknown, not absent. Such a decision is listed whatever the result (LLR-020).
  if (C_PLUS) {
    const dec = f.decisions.find((d) => approvesMerge(headerValue(head(d), 'Rules'), T));
    const unreadable = f.decisions.filter((d) => headerValue(head(d), 'Rules') === undefined && textNamesId(d.text, T));
    for (const d of unreadable) unknown.push({ record: d.path, key: 'Rules' });
    if (dec) check('acceptance', 'accepted', 'pass', `${dec.path}`);
    else if (unreadable.length > 0) check('acceptance', 'accepted', 'unknown', `${unreadable.map((d) => d.path).join(', ')} name ${T} and give no readable Rules`);
    else if (has('accepted')) { find('acceptance', 'accepted', `state accepted without a decision whose Rules hold "gate ${T} merge approved"`); check('acceptance', 'accepted', 'finding', 'no decision approves the merge'); }
    else check('acceptance', 'accepted', 'pending', `a human decision "Rules: gate ${T} merge approved"`);
  }

  // ---- level (LLR-040): the recorded level against `asdlc level`'s proposal, at every level and in every state. The
  // finding is a criterion of the task's first transition out of proposed at its recorded level.
  {
    const proposal = proposeLevel(f.level);
    const cmp = compareLevel(proposal, level, f.level.decisions, T);
    const first: State = level === 'D' ? 'built' : 'specified';
    for (const file of proposal.unknownSeverityFiles) unknown.push({ record: file, key: 'Severity' });
    // The scope the level check used (R-T-024-2 change 2): its task.md's Files, when it could not be read there.
    if ('unknown' in f.level.scope && f.level.scope.record !== undefined) unknown.push({ record: f.level.scope.record, key: 'Files' });
    // Every possible lowering decision is listed whatever the verdict (R-T-024-1 change 3).
    for (const d of cmp.possible) unknown.push({ record: d.path, key: d.path.endsWith('.md') ? 'Rules' : 'decision files (not listed)' });
    const shown = `proposal ${proposalWord(proposal)}, recorded ${level}`;
    if (cmp.kind === 'at-least') check('level', first, 'pass', `${shown}: the recorded level is at least the proposal`);
    else if (cmp.kind === 'lowered') check('level', first, 'pass', `${shown}: lowered by ${cmp.decision} (${cmp.rule})`);
    else if (cmp.kind === 'unknown') check('level', first, 'unknown', `${shown}: ${cmp.reason}`);
    else {
      const why = firstReason(proposal)?.text ?? 'no reason recorded';
      find('level', first, `level ${level} is lower than the proposal ${proposalWord(proposal)} of asdlc level (${why}), and no decision lowers it`);
      check('level', first, 'finding', `${shown}: lower, and no decision lowers it`);
    }
  }

  if (level === 'B' || level === 'A') for (const n of NOT_YET_BA) check(n, 'any', 'not evaluated', `level ${level} check, T-006`);

  // ---- waivers. One whose Finding cannot be read leaves the findings its text names "waiver unknown": not counted.
  const waiverOf = new Map<string, string>();
  const unreadableWaivers: RecordText[] = [];
  for (const w of f.waivers) {
    const id = headerValue(head(w), 'Finding');
    if (id === undefined) { unknown.push({ record: w.path, key: 'Finding' }); unreadableWaivers.push(w); }
    else if (!waiverOf.has(id)) waiverOf.set(id, idOf(w.path));
  }
  const findings: Finding[] = raw.map((x) => {
    const w = waiverOf.get(x.id);
    if (w) return { ...x, waivedBy: w };
    const maybe = unreadableWaivers.find((u) => textNamesId(u.text, x.id));
    return maybe ? { ...x, waiverUnknown: idOf(maybe.path) } : x;
  });
  const seenUnknown = new Set<string>();
  const unknownOnce = unknown.filter((u) => { const k = `${u.record}\u0000${u.key}`; if (seenUnknown.has(k)) return false; seenUnknown.add(k); return true; });

  const next = legalTransitions(state, level).map((t) => `${t.from} → ${t.to}: ${t.exit}`);
  return { task: T, state, level, ...about, checks, findings, unknown: unknownOnce, stale, next, warnings };
}

/**
 * The impact-set item ids a review names (LLR-045): `I-n` as a whole id (not after a letter, a digit or `-`, not
 * followed by a digit), and every id of a range `I-a` … `I-b` joined by `to`, `through`, `-`, `–`, `—`, `…`, `...` or `..`.
 */
export function idsNamedBy(text: string): (n: number) => boolean {
  const singles = new Set<number>();
  const ranges: [number, number][] = [];
  // Each range is kept as its bounds and tested against the actual ids (R-T-025-1, change 1): no cut-off, no loop.
  for (const m of text.matchAll(/(?<![A-Za-z0-9-])I-(\d+)\s*(?:to|through|\.\.\.|\.\.|…|–|—|-)\s*I-(\d+)(?!\d)/g)) {
    const a = Number(m[1]); const b = Number(m[2]);
    if (a <= b) ranges.push([a, b]);
  }
  for (const m of text.matchAll(/(?<![A-Za-z0-9-])I-(\d+)(?!\d)/g)) singles.add(Number(m[1]));
  return (n: number): boolean => singles.has(n) || ranges.some(([a, b]) => a <= n && n <= b);
}

/** A finding `--enforce` counts: not waived, and not named by a waiver that could not be read. */
export function counts(x: Finding): boolean {
  return x.waivedBy === undefined && x.waiverUnknown === undefined;
}

/** `--enforce`: 1 when a finding counts; 0 otherwise. `unknown` never counts. */
export function enforcedExit(r: GateResult): number {
  return r.findings.some(counts) ? 1 : 0;
}

// ---------------------------------------------------------------- task → test trace (LLR-011)

export interface TraceLinks {
  /** `Tests` of task.md; `undefined` when it could not be read. */
  readonly tests: readonly string[] | undefined;
  readonly missingTests: readonly string[];
  readonly llrs: readonly { readonly id: string; readonly path: string; readonly tests: readonly string[] }[];
  /** LLR files whose `Task` could not be read: possible members of the task's set, with the listed tests naming them. */
  readonly unassigned: readonly { readonly id: string; readonly path: string; readonly tests: readonly string[] }[];
}

/** The declared links: an LLR is linked to a listed test file that names its id. */
export function traceLinks(f: Pick<GateFacts, 'taskRecord' | 'llrs' | 'unassignedLlrs' | 'tests'>): TraceLinks {
  const h = f.taskRecord ? readHeader(f.taskRecord.text) : undefined;
  const tests = h && headerValue(h, 'Tests') !== undefined ? headerList(h, 'Tests') : undefined;
  const present = (tests ?? []).filter((p) => f.tests.get(p) !== undefined);
  const missingTests = (tests ?? []).filter((p) => f.tests.get(p) === undefined);
  const link = (records: readonly RecordText[]) => records.map((r) => {
    const id = llrIdOf(r.path);
    const re = new RegExp(`\\b${id}\\b`);
    return { id, path: r.path, tests: present.filter((p) => re.test(f.tests.get(p) ?? '')) };
  }).sort((a, b) => a.id.localeCompare(b.id));
  return { tests, missingTests, llrs: link(f.llrs), unassigned: link(f.unassignedLlrs) };
}

/**
 * The step from LLR to test at B and A: the test files of `Tests` that exist (LLR-011's), and the ones whose text names
 * each LLR by `textNamesId`, the rule of every other step (the manager's disposition of F-040, LLR-051 correction of
 * 2026-12-01). At C the link stays LLR-011's `traceLinks`.
 */
function testLinksOf(f: Pick<GateFacts, 'tests'>, tl: TraceLinks): TestLinks {
  const present = tl.tests === undefined ? undefined : tl.tests.filter((p) => !tl.missingTests.includes(p));
  return {
    tests: present,
    missingTests: tl.missingTests,
    byLlr: new Map([...tl.llrs, ...tl.unassigned].map((l) => [l.id, (present ?? []).filter((p) => textNamesId(f.tests.get(p) ?? '', l.id))])),
  };
}

/** The trace at B and A of the task's facts (LLR-051, LLR-052): the one computation the gate and `asdlc trace` share. */
export function depthTraceOf(f: Pick<GateFacts, 'task' | 'taskRecord' | 'llrs' | 'unassignedLlrs' | 'tests' | 'traceDepth'>, level: 'B' | 'A'): DepthTrace {
  return traceAtDepth({ task: f.task, level, taskRecord: f.taskRecord, llrs: f.llrs, unassignedLlrs: f.unassignedLlrs, testLinks: testLinksOf(f, traceLinks(f)), depth: f.traceDepth });
}

/**
 * The file `asdlc trace` writes (LLR-051, DDD-007 D-5): at B and A the depth's; at C and D LLR-011's, unchanged; when
 * `Level` cannot be read, LLR-011's with one line saying so. The level is read as `evaluateGate` reads it.
 */
export function traceFileOf(f: Pick<GateFacts, 'task' | 'status' | 'taskRecord' | 'llrs' | 'unassignedLlrs' | 'tests' | 'traceDepth'>): string {
  const level = (headerValue(readHeader(f.status.text), 'Level') ?? '').toUpperCase();
  if (level === 'B' || level === 'A') return renderDepthTrace(depthTraceOf(f, level));
  const c = renderTrace(f.task, traceLinks(f));
  if (level === 'C' || level === 'D') return c;
  const cut = c.indexOf('\n\n');
  return `${c.slice(0, cut)}\n\nLevel could not be read: the level-C links only${c.slice(cut)}`;
}

// ---------------------------------------------------------------- rendering

const cell = (s: string): string => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function renderGate(r: GateResult, evaluated: string): string {
  const out: string[] = [
    `# Gate — ${r.task}`,
    '',
    `Evaluated ${evaluated} by \`asdlc gate\`; this file is rewritten at each run.`,
    `State ${r.state ?? 'unknown'} · Level ${r.level ?? 'unknown'} · current candidate ${r.candidate ?? 'unknown'}${r.candidate !== undefined && r.candidateSource !== undefined ? ` (${r.candidateSource})` : ''}`,
    ...(r.treeLine !== undefined ? [r.treeLine] : []),
    '',
    '## Checks',
    '',
    '| Check | Criterion of | Result | Detail |',
    '|---|---|---|---|',
    ...r.checks.map((c) => `| ${cell(c.name)} | ${c.criterionOf} | ${c.result} | ${cell(c.detail)} |`),
    '',
    '## Findings',
    '',
    ...(r.findings.length === 0 ? ['None.'] : r.findings.map((x) => `- \`${x.id}\` — ${x.severity}${x.waivedBy ? ` — waived by ${x.waivedBy}` : ''}${x.waiverUnknown ? ` — waiver unknown (${x.waiverUnknown} names it; its Finding could not be read)` : ''} — ${x.text}`)),
  ];
  if (r.warnings.length > 0) out.push('', '## Warnings', '', ...r.warnings.map((w) => `- ${w}`));
  if (r.unknown.length > 0) out.push('', '## Unknown → bookkeeper', '', ...r.unknown.map((u) => `- ${u.record}: ${u.key}`));
  if (r.stale.length > 0) out.push('', '## Stale records (another candidate)', '', ...r.stale.map((s) => `- ${s}`));
  if (r.next.length > 0) out.push('', '## Next', '', ...r.next.map((n) => `- ${n}`));
  return `${out.join('\n')}\n`;
}

export function renderTrace(task: string, t: TraceLinks): string {
  const rows = [
    `| ${task} (the task) | ${t.tests === undefined ? 'unknown (Tests could not be read)' : cell(t.tests.filter((p) => !t.missingTests.includes(p)).join(', ') || 'none')} | ${t.tests === undefined ? 'unknown' : t.tests.length - t.missingTests.length > 0 ? 'linked' : 'unlinked'} |`,
    ...t.llrs.map((l) => (t.tests === undefined ? `| ${l.id} | unknown (Tests could not be read) | unknown |` : `| ${l.id} | ${cell(l.tests.join(', ') || 'none')} | ${l.tests.length > 0 ? 'linked' : 'unlinked'} |`)),
    ...t.unassigned.map((l) => `| ${l.id} (Task could not be read; may be this task's) | ${t.tests === undefined ? 'unknown (Tests could not be read)' : cell(l.tests.join(', ') || 'none')} | unknown |`),
  ];
  return [
    `# Trace — ${task} (level C: task → test)`,
    '',
    'Written by `asdlc trace`; rewritten at each run. A link is a fact: the test file names the requirement. It is not',
    'proof that the test\'s assertions check it; the trace verifier judges that.',
    '',
    '| Requirement | Test files naming it | Link |',
    '|---|---|---|',
    ...rows,
    ...(t.missingTests.length > 0 ? ['', `Listed in Tests and missing: ${t.missingTests.join(', ')}`] : []),
    ...(t.unassigned.length > 0 ? ['', `The requirement set is incomplete: ${t.unassigned.map((u) => u.path).join(', ')} give no readable Task (→ bookkeeper).`] : []),
    '',
  ].join('\n');
}
