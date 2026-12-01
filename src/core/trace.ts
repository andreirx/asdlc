/**
 * The trace at levels B and A (LLR-051, LLR-052, LLR-053 and their corrections; DDD-007). Pure: `tools/trace` and
 * `tools/gate` read the files, git and the syntax tree and hand the facts in. The level-C links are LLR-011's
 * `traceLinks` in `core/gate`, unchanged, and are never called at B and A. At B and A this module reads the task's
 * `HLR` and `Tests` lines, chooses the task's LLRs and makes every link itself, with one rule for a declared id,
 * `textNamesId` (the manager's dispositions of F-040 and R-T-027-1, task.md of T-027).
 *
 * The rule of absence (LLR-051 correction): a link is stated missing only when every fact that could give it was
 * read; otherwise the step is `unknown` and names the facts not read. A header that reads `unknown` is an unread key.
 *
 * @module core
 * @maturity PROTOTYPE
 */

import { foldPath } from './depgraph.js';
import { headerList, headerValue, linesOutsideFences, readHeader, textNamesId } from './record.js';

// ---------------------------------------------------------------- the facts (DDD-007 D-2)

/** A changed source file of the task's change: its text, or why it could not be read. */
export type CodeItem = { readonly path: string; readonly text: string } | { readonly path: string; readonly unreadable: string };

/** The one guarded read of a file: its text, a confirmed absence, or why it could not be read (R-T-027-1 change 2). */
export type FileRead = { readonly kind: 'text'; readonly text: string } | { readonly kind: 'absent' } | { readonly kind: 'unreadable'; readonly reason: string };

/** One `it`/`test` call (DDD-007 D-4): its line, its title, its source text and the titles of the `describe` calls around it. */
export interface TestCase {
  readonly line: number;
  readonly title: string;
  readonly callText: string;
  /** The first argument's source text of each enclosing `describe` call, outermost first. */
  readonly describeTitles: readonly string[];
}
export type TestCases = { readonly kind: 'cases'; readonly cases: readonly TestCase[] } | { readonly kind: 'unknown'; readonly reason: string };

/** The names a folder holds, or why it could not be listed. A folder that does not exist holds no name. */
export type Listing = { readonly kind: 'names'; readonly names: readonly string[] } | { readonly kind: 'unreadable'; readonly reason: string };

export interface TraceDepthFacts {
  /** The words naming the change's basis, and the `BLANK_START_COMMIT` words when they apply. */
  readonly baseline: string;
  /** LLR-041's change: the code items and the changed test files (by `repoPath`), or why it could not be read. */
  readonly change:
    | { readonly kind: 'known'; readonly code: readonly CodeItem[]; readonly changedTests: readonly string[] }
    | { readonly kind: 'unknown'; readonly reason: string };
  /** The one read of each file of `Tests` ∪ the changed test files, keyed by `repoPath` (R-T-027-1 changes 2 and 4). */
  readonly testFiles: ReadonlyMap<string, FileRead>;
  /** For each test file read as text: its test cases, or "does not parse". Keyed as `testFiles`. */
  readonly testCases: ReadonlyMap<string, TestCases>;
  /** `process/output/llr/`, `process/output/tasks/` (folders), `process/input/hlr/` (D-3). */
  readonly requirementFiles: { readonly llr: Listing; readonly tasks: Listing; readonly hlr: Listing };
  /** Every LLR file read, before any choice by `Task` (R-T-027-1 change 1): the B/A trace chooses the members itself. */
  readonly llrRecords: readonly { readonly path: string; readonly text: string }[];
  /** LLR files that are listed and could not be read: possible members whose `Task` and `Parent` were not read (B-T-027-1, D-2). */
  readonly unreadableLlrs: readonly string[];
}

export interface DepthInput {
  readonly task: string;
  readonly level: 'B' | 'A';
  readonly taskRecord: { readonly path: string; readonly text: string } | undefined;
  readonly depth: TraceDepthFacts;
}

// ---------------------------------------------------------------- the result

export type Step = { readonly kind: 'linked' } | { readonly kind: 'missing' } | { readonly kind: 'unknown'; readonly why: string };

export interface LlrRow {
  readonly id: string;
  readonly path: string;
  /** The readable `Parent` value; `undefined` when `Parent` could not be read. */
  readonly parent: string | undefined;
  readonly parentStep: Step;
  readonly code: readonly string[];
  readonly codeStep: Step;
  readonly tests: readonly string[];
  readonly testStep: Step;
  readonly flagged: boolean;
}

export interface HlrRow { readonly id: string; readonly step: Step }

/** The `Tests` files of the task, as the depth read them. */
export interface TestsLine {
  /** The listed paths (by `repoPath`), once each; `undefined` when `Tests` could not be read. */
  readonly listed: readonly string[] | undefined;
  readonly present: readonly string[];
  readonly missing: readonly string[];
  readonly unreadable: readonly { readonly path: string; readonly reason: string }[];
}

export type DerivedKind = 'derived requirement' | 'requirement with no parent' | 'code with no requirement of the task' | 'test with no requirement';
export interface DerivedEntry {
  readonly kind: DerivedKind;
  /** `path`, `path:line`, or `path:line 'title'`. */
  readonly location: string;
  /** The file the entry belongs to (a test case's file, a code item, an LLR file). */
  readonly path: string;
  readonly state: 'flagged derived' | 'not flagged derived' | 'unknown' | 'no test case found';
  /** What the entry adds after its location (an LLR's `Parent`; why it is unknown). */
  readonly note?: string;
  /** The id a reverse-direction finding names: the LLR id for kinds 1 and 2. */
  readonly id?: string;
}

export interface DepthTrace {
  readonly task: string;
  readonly level: 'B' | 'A';
  readonly baseline: string;
  /** The task's HLR ids; `undefined` when the `HLR` line could not be read. */
  readonly hlrs: readonly string[] | undefined;
  readonly hlrRows: readonly HlrRow[];
  readonly llrRows: readonly LlrRow[];
  /** Rows for the possible members: an LLR file whose `Task` cannot be read, or one that could not be read. */
  readonly possibleMembers: readonly { readonly id: string; readonly path: string; readonly why: string; readonly tests: readonly string[]; readonly testStep: Step }[];
  readonly tests: TestsLine;
  readonly changeUnknown: string | undefined;
  readonly codeUnread: readonly { readonly path: string; readonly unreadable: string }[];
  readonly derived: readonly DerivedEntry[];
  readonly unknownKeys: readonly { readonly record: string; readonly key: string }[];
}

// ---------------------------------------------------------------- rules

/** LLR-052: `DERIVED` in capitals, with no letter, digit or `_` just before or after it. */
const DERIVED = /(?<![A-Za-z0-9_])DERIVED(?![A-Za-z0-9_])/;
export const flaggedDerived = (text: string): boolean => DERIVED.test(text);

const nameOf = (path: string): string => path.split('/').pop() ?? path;
/** The id of an LLR file at B and A: its name without `.md`, the same id the reverse direction reads (R-T-027-1 change 3). */
export const llrIdOfPath = (path: string): string => nameOf(path).replace(/\.md$/, '');

/**
 * One spelling per repository path (R-T-027-1 change 4): `.` and `..` segments and repeated `/` folded
 * (`./src/a.test.ts` is `src/a.test.ts`). A path that leaves the repository, or an absolute one, is kept as written:
 * its read says why it is not a file of the repository.
 */
export function repoPath(path: string): string {
  if (path.startsWith('/')) return path;
  return foldPath(path) ?? path;
}

/**
 * Whether a `repoPath` names a file of the repository (R-T-027-2 change 1): not absolute, not leaving it. Any other path
 * is reported as written and never read, so no other file's text is credited to it.
 */
export function insideRepository(path: string): boolean {
  // the folding decides, not the start of the spelling: `./../x` and `sub/../../x` leave the repository (R-T-027-3)
  return !path.startsWith('/') && foldPath(path) !== undefined;
}

/**
 * The B/A reading of a task's `Tests` line (R-T-027-2 change 2): the listed paths by `repoPath`, once each; `undefined`
 * when the task record is absent or the line is absent or reads `unknown`. The tools apply it before opening a file.
 */
export function testsListedAtDepth(taskText: string | undefined): string[] | undefined {
  if (taskText === undefined || valueOf(taskText, 'Tests') === undefined) return undefined;
  return [...new Set(headerList(readHeader(taskText), 'Tests').map(repoPath))];
}

/** DDD-003 of T-027 (DDD-007 D-3): which listed names are requirement ids. */
export function requirementIds(files: TraceDepthFacts['requirementFiles']): { ids: ReadonlySet<string>; unlisted: readonly string[] } {
  const ids = new Set<string>();
  const unlisted: string[] = [];
  const md = (l: Listing, folder: string, each: (name: string) => void): void => {
    if (l.kind === 'unreadable') { unlisted.push(`${folder} could not be listed (${l.reason})`); return; }
    for (const n of l.names) if (n.endsWith('.md') && n !== 'README.md') each(n.slice(0, -3));
  };
  md(files.llr, 'process/output/llr', (id) => ids.add(id));
  if (files.tasks.kind === 'unreadable') unlisted.push(`process/output/tasks could not be listed (${files.tasks.reason})`);
  else for (const n of files.tasks.names) ids.add(n);
  md(files.hlr, 'process/input/hlr', (id) => {
    ids.add(id);
    const m = /^([A-Za-z]+-\d+)-/.exec(id);
    if (m) ids.add(m[1]!);
  });
  return { ids, unlisted };
}

/** A header value that reads as a value: present, and not the word `unknown` (R-T-027-1 change 1, as `Role` at B and A). */
const valueOf = (text: string, key: string): string | undefined => {
  const v = headerValue(readHeader(text), key);
  return v === undefined || v.trim().toLowerCase() === 'unknown' ? undefined : v;
};
const listOf = (text: string, key: string): string[] | undefined => (valueOf(text, key) === undefined ? undefined : headerList(readHeader(text), key));

export function traceAtDepth(input: DepthInput): DepthTrace {
  const { task: T, depth } = input;
  const unknownKeys: { record: string; key: string }[] = [];
  const taskPath = input.taskRecord?.path ?? `process/output/tasks/${T}/task.md`;
  const hlrs = input.taskRecord ? listOf(input.taskRecord.text, 'HLR') : undefined;
  if (hlrs === undefined) unknownKeys.push({ record: taskPath, key: 'HLR' });

  // ---- the task's LLRs: chosen here, by `textNamesId` on a readable `Task` (R-T-027-1 changes 1 and 3)
  const members: { path: string; text: string }[] = [];
  const possible: { id: string; path: string; text: string | undefined; why: string }[] = [];
  for (const r of depth.llrRecords) {
    const taskValue = valueOf(r.text, 'Task');
    if (taskValue === undefined) { possible.push({ id: llrIdOfPath(r.path), path: r.path, text: r.text, why: 'Task could not be read; may be this task\'s' }); unknownKeys.push({ record: r.path, key: 'Task' }); }
    else if (textNamesId(taskValue, T)) members.push(r);
  }
  for (const p of depth.unreadableLlrs) { possible.push({ id: llrIdOfPath(p), path: p, text: undefined, why: 'file could not be read; may be this task\'s' }); unknownKeys.push({ record: p, key: '(file could not be read)' }); }
  possible.sort((a, b) => a.id.localeCompare(b.id));
  const llrUnlisted = depth.requirementFiles.llr.kind === 'unreadable' ? `process/output/llr could not be listed (${depth.requirementFiles.llr.reason})` : undefined;

  // ---- the task's Tests files: one read outcome each (R-T-027-1 changes 1, 2, 4)
  const listed = testsListedAtDepth(input.taskRecord?.text);
  if (input.taskRecord && listed === undefined) unknownKeys.push({ record: taskPath, key: 'Tests' });
  const present: string[] = [];
  const missing: string[] = [];
  const testsUnread: { path: string; reason: string }[] = [];
  for (const p of listed ?? []) {
    const r = depth.testFiles.get(p) ?? { kind: 'unreadable', reason: 'not read' };
    if (r.kind === 'text') present.push(p); else if (r.kind === 'absent') missing.push(p); else testsUnread.push({ path: p, reason: r.reason });
  }
  const textOf = (p: string): string => { const r = depth.testFiles.get(p); return r?.kind === 'text' ? r.text : ''; };
  const testStepOf = (id: string): { tests: string[]; step: Step } => {
    if (listed === undefined) return { tests: [], step: { kind: 'unknown', why: 'Tests could not be read' } };
    const tests = present.filter((p) => textNamesId(textOf(p), id));
    if (tests.length > 0) return { tests, step: { kind: 'linked' } };
    if (testsUnread.length > 0) return { tests, step: { kind: 'unknown', why: `${testsUnread.map((u) => `${u.path} (${u.reason})`).join(', ')} could not be read` } };
    return { tests, step: { kind: 'missing' } };
  };

  // ---- LLR rows
  const codeUnread = depth.change.kind === 'unknown' ? [] : depth.change.code.filter((c): c is { path: string; unreadable: string } => 'unreadable' in c);
  const codeRead = depth.change.kind === 'unknown' ? [] : depth.change.code.filter((c): c is { path: string; text: string } => 'text' in c);
  const changeUnknown = depth.change.kind === 'unknown' ? depth.change.reason : undefined;
  const llrRows: LlrRow[] = [...members].sort((a, b) => llrIdOfPath(a.path).localeCompare(llrIdOfPath(b.path))).map((r) => {
    const id = llrIdOfPath(r.path);
    const parent = valueOf(r.text, 'Parent');
    if (parent === undefined) unknownKeys.push({ record: r.path, key: 'Parent' });
    const parentStep: Step = parent === undefined ? { kind: 'unknown', why: 'Parent could not be read' }
      : hlrs === undefined ? { kind: 'unknown', why: 'the HLR line of task.md could not be read' }
        : hlrs.some((h) => textNamesId(parent, h)) ? { kind: 'linked' } : { kind: 'missing' };
    const code = codeRead.filter((c) => textNamesId(c.text, id)).map((c) => c.path).sort();
    const codeStep: Step = code.length > 0 ? { kind: 'linked' }
      : changeUnknown !== undefined ? { kind: 'unknown', why: `the change could not be read: ${changeUnknown}` }
        : codeUnread.length > 0 ? { kind: 'unknown', why: `${codeUnread.map((c) => `${c.path} (${c.unreadable})`).join(', ')} could not be read` }
          : { kind: 'missing' };
    const { tests, step: testStep } = testStepOf(id);
    const flagged = flaggedDerived(linesOutsideFences(r.text).map((l) => l.text).join('\n'));
    return { id, path: r.path, parent, parentStep, code, codeStep, tests, testStep, flagged };
  });

  // ---- HLR rows (LLR-051 correction: a possible member makes the step unknown only when it could name the HLR)
  const hlrRows: HlrRow[] = (hlrs ?? []).map((h) => {
    if (llrRows.some((r) => r.parent !== undefined && textNamesId(r.parent, h))) return { id: h, step: { kind: 'linked' } };
    const could: string[] = [];
    for (const r of llrRows) if (r.parent === undefined) could.push(`${r.path} (Parent)`);
    for (const p of possible) {
      const pp = p.text === undefined ? undefined : valueOf(p.text, 'Parent');
      if (p.text === undefined) could.push(`${p.path} (file)`);
      else if (pp === undefined) { could.push(`${p.path} (Task, Parent)`); unknownKeys.push({ record: p.path, key: 'Parent' }); }
      else if (textNamesId(pp, h)) could.push(`${p.path} (Task)`);
    }
    if (llrUnlisted !== undefined) could.push(llrUnlisted);
    return { id: h, step: could.length > 0 ? { kind: 'unknown', why: `not read: ${could.join(', ')}` } : { kind: 'missing' } };
  });

  // ---- derived items (LLR-052 and its correction)
  const derived: DerivedEntry[] = [];
  for (const r of llrRows) if (r.flagged) derived.push({ kind: 'derived requirement', location: r.path, path: r.path, state: 'flagged derived', note: `Parent ${r.parent ?? 'unknown'}`, id: r.id });
  for (const r of llrRows) if (r.parentStep.kind === 'missing') derived.push({ kind: 'requirement with no parent', location: r.path, path: r.path, state: r.flagged ? 'flagged derived' : 'not flagged derived', note: `Parent ${r.parent || 'none'}`, id: r.id });

  const memberIds = llrRows.map((r) => r.id);
  if (changeUnknown !== undefined) derived.push({ kind: 'code with no requirement of the task', location: '(the change)', path: '', state: 'unknown', note: `the change could not be read: ${changeUnknown}` });
  for (const c of [...codeRead, ...codeUnread].sort((a, b) => a.path.localeCompare(b.path))) {
    if ('unreadable' in c) { derived.push({ kind: 'code with no requirement of the task', location: `${c.path}:1`, path: c.path, state: 'unknown', note: `could not be read (${c.unreadable})` }); continue; }
    if (textNamesId(c.text, T) || memberIds.some((id) => textNamesId(c.text, id))) continue;
    const maybe = possible.filter((p) => textNamesId(c.text, p.id));
    if (maybe.length > 0) derived.push({ kind: 'code with no requirement of the task', location: `${c.path}:1`, path: c.path, state: 'unknown', note: `it names ${maybe.map((p) => `${p.id} (${p.path}: ${p.text === undefined ? 'file could not be read' : 'Task could not be read'})`).join(', ')}` });
    else if (llrUnlisted !== undefined) derived.push({ kind: 'code with no requirement of the task', location: `${c.path}:1`, path: c.path, state: 'unknown', note: llrUnlisted });
    else derived.push({ kind: 'code with no requirement of the task', location: `${c.path}:1`, path: c.path, state: flaggedDerived(c.text) ? 'flagged derived' : 'not flagged derived' });
  }

  const { ids, unlisted } = requirementIds(depth.requirementFiles);
  const idList = [...ids];
  if (changeUnknown !== undefined) derived.push({ kind: 'test with no requirement', location: '(the changed test files)', path: '', state: 'unknown', note: `the change could not be read: ${changeUnknown}; the files of Tests were read` });
  for (const [path, read] of [...depth.testFiles].sort(([a], [b]) => a.localeCompare(b))) {
    if (read.kind === 'absent') continue; // a listed file that does not exist is `trace:missing`, not a test case
    if (read.kind === 'unreadable') { derived.push({ kind: 'test with no requirement', location: path, path, state: 'unknown', note: `could not be read (${read.reason})` }); continue; }
    const tc = depth.testCases.get(path) ?? { kind: 'unknown', reason: 'not parsed' };
    if (tc.kind === 'unknown') { derived.push({ kind: 'test with no requirement', location: path, path, state: 'unknown', note: tc.reason }); continue; }
    if (tc.cases.length === 0) { derived.push({ kind: 'test with no requirement', location: path, path, state: 'no test case found' }); continue; }
    for (const c of tc.cases) {
      const text = [...c.describeTitles, c.callText].join('\n');
      if (idList.some((id) => textNamesId(text, id))) continue;
      const location = `${path}:${c.line} '${c.title}'`;
      if (unlisted.length > 0) derived.push({ kind: 'test with no requirement', location, path, state: 'unknown', note: unlisted.join('; ') });
      else derived.push({ kind: 'test with no requirement', location, path, state: flaggedDerived(text) ? 'flagged derived' : 'not flagged derived' });
    }
  }

  return {
    task: T, level: input.level, baseline: depth.baseline, hlrs, hlrRows, llrRows,
    possibleMembers: possible.map(({ id, path, why }) => { const ts = testStepOf(id); return { id, path, why, tests: ts.tests, testStep: ts.step }; }),
    tests: { listed, present, missing, unreadable: testsUnread }, changeUnknown, codeUnread, derived, unknownKeys,
  };
}

/** The derived items `asdlc trace` counts: established ones only, flagged or not (R-T-027-1 change 2). */
export const derivedCount = (t: DepthTrace): number => t.derived.filter((d) => d.state === 'flagged derived' || d.state === 'not flagged derived').length;

/**
 * LLR-053: every finding of the trace check at B and A (LLR-011's included, on this module's links), and why the check
 * is `unknown` when no finding is given. Ids are without the task prefix (`find` adds it).
 */
export function depthFindings(t: DepthTrace): { findings: { id: string; text: string }[]; unknown: string[] } {
  const findings: { id: string; text: string }[] = [];
  const unknown: string[] = [];
  // LLR-011's findings, on the depth's read of Tests: an unreadable file is not "does not exist"
  if (t.tests.listed === undefined) unknown.push('Tests could not be read');
  else {
    for (const p of t.tests.missing) findings.push({ id: `trace:missing:${p}`, text: `${p} is listed in Tests and does not exist` });
    if (t.tests.present.length === 0 && t.tests.unreadable.length === 0) findings.push({ id: 'trace:task', text: 'Tests names no test file that exists: the task has no test' });
    for (const u of t.tests.unreadable) unknown.push(`${u.path} is listed in Tests and could not be read (${u.reason})`);
  }
  for (const r of t.llrRows) if (r.testStep.kind === 'missing') findings.push({ id: `trace:${r.id}`, text: `${r.id} is named by no test file listed in Tests` });
  for (const h of t.hlrRows) {
    if (h.step.kind === 'missing') findings.push({ id: `trace:hlr:${h.id}`, text: `${h.id} is refined by no LLR of ${t.task}` });
    else if (h.step.kind === 'unknown') unknown.push(`${h.id}: ${h.step.why}`);
  }
  if (t.hlrs === undefined) unknown.push('the HLR line of task.md could not be read');
  for (const r of t.llrRows) {
    if (r.codeStep.kind === 'missing') findings.push({ id: `trace:nocode:${r.id}`, text: `${r.id} is named by no changed source file of ${t.task}` });
    else if (r.codeStep.kind === 'unknown' && t.codeUnread.length === 0) unknown.push(`${r.id}: ${r.codeStep.why}`);
    if (r.parentStep.kind === 'unknown') unknown.push(`${r.id}: ${r.parentStep.why}`);
  }
  // an unread changed source file is `unknown` at B and A, whatever the links the other files give (R-T-027-1 change 2)
  for (const c of t.codeUnread) unknown.push(`${c.path}, a changed source file, could not be read (${c.unreadable})`);
  if (t.possibleMembers.length > 0) unknown.push(`the LLR set is incomplete: ${t.possibleMembers.map((p) => `${p.id} (${p.why})`).join(', ')}`);
  if (t.level === 'A') {
    const byFile = new Map<string, string[]>();
    for (const d of t.derived) {
      if (d.state === 'unknown') { if (!(d.kind === 'code with no requirement of the task' && t.codeUnread.some((c) => c.path === d.path))) unknown.push(`${d.location}: ${d.note ?? 'unknown'}`); continue; }
      if (d.state !== 'not flagged derived') continue;
      if (d.kind === 'test with no requirement') byFile.set(d.path, [...(byFile.get(d.path) ?? []), d.location.slice(d.path.length + 1)]);
      else if (d.kind === 'code with no requirement of the task') findings.push({ id: `trace:code:${d.path}`, text: `${d.path} is a changed source file that names no requirement of ${t.task} and is not flagged DERIVED` });
      else if (d.kind === 'requirement with no parent') findings.push({ id: `trace:parent:${d.id}`, text: `${d.id}'s Parent (${d.note?.replace(/^Parent /, '')}) names no HLR of ${t.task}, and it is not flagged DERIVED` });
    }
    for (const [path, cases] of byFile) findings.push({ id: `trace:test:${path}`, text: `${path} holds test cases with no requirement, not flagged DERIVED: ${cases.map((c) => `line ${c}`).join('; ')}` });
  }
  return { findings, unknown };
}

/** LLR-053: the check's detail at B and A (DDD-007 D-5 wording). */
export function depthPassDetail(t: DepthTrace): string {
  const cellOf = (s: Step, xs: readonly string[]): string => (xs.length > 0 ? xs.join(', ') : s.kind === 'unknown' ? 'unknown' : 'none');
  const chain = t.llrRows.map((r) => `${r.id} → ${cellOf(r.codeStep, r.code)} → ${cellOf(r.testStep, r.tests)}`).join('; ') || 'no LLR';
  const n = derivedCount(t);
  return n > 0 ? `${chain}; ${n} derived items listed by \`asdlc trace\` in process/verification/trace/${t.task}.md` : chain;
}

// ---------------------------------------------------------------- the file `asdlc trace` writes at B and A

const cell = (s: string): string => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');

function chainState(r: LlrRow, task: string): string {
  const parts: string[] = [];
  const add = (s: Step, missing: string): void => { if (s.kind === 'missing') parts.push(missing); else if (s.kind === 'unknown') parts.push(`unknown: ${s.why}`); };
  add(r.parentStep, `parent not an HLR of ${task}`);
  add(r.codeStep, 'no code');
  add(r.testStep, 'no test');
  return parts.length === 0 ? 'linked' : parts.join('; ');
}

/** A cell of linked files: the files, or `unknown` when the step is unknown, or `none` (R-T-027-1 change 2). */
const linkCell = (s: Step, xs: readonly string[]): string => cell(xs.length > 0 ? xs.join(', ') : s.kind === 'unknown' ? 'unknown' : 'none');

export function renderDepthTrace(t: DepthTrace): string {
  const ts = t.tests;
  const title = t.level === 'B' ? 'level B: HLR → LLR → code → test' : 'level A: both directions';
  const taskTests = ts.listed === undefined ? 'unknown (Tests could not be read)' : ts.present.length > 0 ? cell(ts.present.join(', ')) : ts.unreadable.length > 0 ? 'unknown' : 'none';
  const taskLink = ts.listed === undefined ? 'unknown' : ts.present.length > 0 ? 'linked' : ts.unreadable.length > 0 ? 'unknown' : 'unlinked';
  const rows = [
    `| ${t.task} (the task) | ${t.hlrs === undefined ? 'unknown' : cell(t.hlrs.join(', ') || 'none')} | — | ${taskTests} | ${taskLink} |`,
    ...t.llrRows.map((r) => `| ${r.id} | ${r.parent === undefined ? 'unknown' : cell(r.parent || 'none')} | ${linkCell(r.codeStep, r.code)} | ${linkCell(r.testStep, r.tests)} | ${cell(chainState(r, t.task))} |`),
    ...t.possibleMembers.map((p) => `| ${p.id} (${p.why}) | unknown | — | ${linkCell(p.testStep, p.tests)} | unknown |`),
    ...t.hlrRows.flatMap((h) => (h.step.kind === 'missing' ? [`| ${h.id} | — | — | — | no LLR |`] : h.step.kind === 'unknown' ? [`| ${h.id} | — | — | — | ${cell(`unknown: ${h.step.why}`)} |`] : [])),
  ];
  const derived = t.derived.length === 0 ? ['None.'] : t.derived.map((d) => `- ${d.kind[0]!.toUpperCase()}${d.kind.slice(1)}: ${d.location}${d.state === 'no test case found' ? ' — no test case found' : ` — ${d.state}`}${d.note !== undefined ? ` (${d.note})` : ''}`);
  return [
    `# Trace — ${t.task} (${title})`,
    '',
    'Written by `asdlc trace`; rewritten at each run. A link is a fact: the file names the requirement. It is not proof',
    'that the code implements it or that the test\'s assertions check it; the trace verifier judges that.',
    '',
    `The change: since ${t.baseline}.${t.changeUnknown !== undefined ? ` It could not be read: ${t.changeUnknown}.` : ''}`,
    '',
    '| Requirement | HLR | Code naming it | Test files naming it | Chain |',
    '|---|---|---|---|---|',
    ...rows,
    ...(ts.missing.length > 0 ? ['', `Listed in Tests and missing: ${ts.missing.join(', ')}`] : []),
    ...(ts.unreadable.length > 0 ? ['', `Listed in Tests and could not be read: ${ts.unreadable.map((u) => `${u.path} (${u.reason})`).join(', ')}`] : []),
    ...(t.possibleMembers.length > 0 ? ['', `The requirement set is incomplete: ${t.possibleMembers.map((p) => p.path).join(', ')} (→ bookkeeper).`] : []),
    '',
    '## Derived (reported upward)',
    '',
    ...derived,
    '',
  ].join('\n');
}
