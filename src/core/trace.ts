/**
 * The trace at levels B and A (LLR-051, LLR-052, LLR-053 and their corrections; DDD-007). Pure: `tools/trace` and
 * `tools/gate` read the files, git and the syntax tree and hand the facts in. The level-C links are LLR-011's
 * `traceLinks` in `core/gate`, unchanged. At B and A every step uses `textNamesId`; the step from LLR to test is
 * computed in `core/gate` over the `Tests` texts and passed in as `TestLinks` (the manager's disposition of F-040,
 * task.md of T-027; LLR-051 correction of 2026-12-01).
 *
 * The rule of absence (LLR-051 correction): a link is stated missing only when every fact that could give it was
 * read; otherwise the step is `unknown` and names the facts not read.
 *
 * @module core
 * @maturity PROTOTYPE
 */

import { headerList, headerValue, linesOutsideFences, readHeader, textNamesId } from './record.js';

// ---------------------------------------------------------------- the facts (DDD-007 D-2)

/** A changed source file of the task's change: its text, or why it could not be read. */
export type CodeItem = { readonly path: string; readonly text: string } | { readonly path: string; readonly unreadable: string };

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
  /** LLR-041's change: the code items and the changed test files, or why it could not be read. */
  readonly change:
    | { readonly kind: 'known'; readonly code: readonly CodeItem[]; readonly changedTests: readonly string[] }
    | { readonly kind: 'unknown'; readonly reason: string };
  /** For each file of `Tests` ∪ the changed test files that exists, in path order. */
  readonly testCases: ReadonlyMap<string, TestCases>;
  /** `process/output/llr/`, `process/output/tasks/` (folders), `process/input/hlr/` (D-3). */
  readonly requirementFiles: { readonly llr: Listing; readonly tasks: Listing; readonly hlr: Listing };
  /** LLR files that are listed and could not be read: possible members whose `Task` and `Parent` were not read (B-T-027-1, D-2). */
  readonly unreadableLlrs: readonly string[];
}

/** The step from LLR to test: the `Tests` files that exist, and per LLR id those whose text names it (`textNamesId`). */
export interface TestLinks {
  /** The `Tests` paths that exist; `undefined` when `Tests` could not be read. */
  readonly tests: readonly string[] | undefined;
  readonly missingTests: readonly string[];
  /** Per LLR id of the task (and per possible member's id), the test files of `Tests` that name it. */
  readonly byLlr: ReadonlyMap<string, readonly string[]>;
}

export interface DepthInput {
  readonly task: string;
  readonly level: 'B' | 'A';
  readonly taskRecord: { readonly path: string; readonly text: string } | undefined;
  readonly llrs: readonly { readonly path: string; readonly text: string }[];
  /** LLR files with no readable `Task` (LLR-011 correction). */
  readonly unassignedLlrs: readonly { readonly path: string; readonly text: string }[];
  readonly testLinks: TestLinks;
  readonly depth: TraceDepthFacts;
}

// ---------------------------------------------------------------- the result

export type Step = { readonly kind: 'linked' } | { readonly kind: 'missing' } | { readonly kind: 'unknown'; readonly why: string };

export interface LlrRow {
  readonly id: string;
  readonly path: string;
  /** The HLR ids its `Parent` names; `undefined` when `Parent` could not be read. */
  readonly parents: readonly string[] | undefined;
  readonly parentStep: Step;
  readonly code: readonly string[];
  readonly codeStep: Step;
  readonly tests: readonly string[];
  readonly testStep: Step;
  readonly flagged: boolean;
}

export interface HlrRow { readonly id: string; readonly step: Step }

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
  /** Rows for the possible members: an LLR file with no readable `Task`, or one that could not be read. */
  readonly possibleMembers: readonly { readonly id: string; readonly path: string; readonly why: string }[];
  readonly testLinks: TestLinks;
  readonly changeUnknown: string | undefined;
  readonly derived: readonly DerivedEntry[];
  readonly unknownKeys: readonly { readonly record: string; readonly key: string }[];
}

// ---------------------------------------------------------------- rules

/** LLR-052: `DERIVED` in capitals, with no letter, digit or `_` just before or after it. */
const DERIVED = /(?<![A-Za-z0-9_])DERIVED(?![A-Za-z0-9_])/;
export const flaggedDerived = (text: string): boolean => DERIVED.test(text);

const nameOf = (path: string): string => path.split('/').pop() ?? path;
const mdId = (path: string): string => nameOf(path).replace(/\.md$/, '');
/** The id of an LLR file: its leading `LLR-<digits>`, else its name without `.md` (as `core/gate`'s `llrIdOf`). */
export const llrIdOfPath = (path: string): string => /^(LLR-\d+)/.exec(nameOf(path))?.[1] ?? mdId(path);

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

/** A header value that reads as a value: present, and not the word `unknown` (as the gate reads `Role` at B and A). */
const valueOf = (text: string, key: string): string | undefined => {
  const v = headerValue(readHeader(text), key);
  return v === undefined || v.trim().toLowerCase() === 'unknown' ? undefined : v;
};
const listOf = (text: string, key: string): string[] | undefined => (valueOf(text, key) === undefined ? undefined : headerList(readHeader(text), key));
const sameId = (a: string, b: string): boolean => a.toUpperCase() === b.toUpperCase();

export function traceAtDepth(input: DepthInput): DepthTrace {
  const { task: T, depth } = input;
  const unknownKeys: { record: string; key: string }[] = [];
  const taskPath = input.taskRecord?.path ?? `process/output/tasks/${T}/task.md`;
  const hlrs = input.taskRecord ? listOf(input.taskRecord.text, 'HLR') : undefined;
  if (hlrs === undefined) unknownKeys.push({ record: taskPath, key: 'HLR' });

  // The facts that could give a link nobody read (the rule of absence).
  const llrUnlisted = depth.requirementFiles.llr.kind === 'unreadable' ? `process/output/llr could not be listed (${depth.requirementFiles.llr.reason})` : undefined;
  const possibleMembers = [
    ...input.unassignedLlrs.map((r) => ({ id: llrIdOfPath(r.path), path: r.path, text: r.text as string | undefined, why: 'Task could not be read; may be this task\'s' })),
    ...depth.unreadableLlrs.map((p) => ({ id: llrIdOfPath(p), path: p, text: undefined as string | undefined, why: 'file could not be read; may be this task\'s' })),
  ].sort((a, b) => a.id.localeCompare(b.id));
  for (const p of possibleMembers) unknownKeys.push({ record: p.path, key: p.text === undefined ? '(file could not be read)' : 'Task' });

  // ---- LLR rows
  const codeUnread = depth.change.kind === 'unknown' ? [] : depth.change.code.filter((c): c is { path: string; unreadable: string } => 'unreadable' in c);
  const codeRead = depth.change.kind === 'unknown' ? [] : depth.change.code.filter((c): c is { path: string; text: string } => 'text' in c);
  const changeUnknown = depth.change.kind === 'unknown' ? depth.change.reason : undefined;
  const llrRows: LlrRow[] = [...input.llrs].sort((a, b) => llrIdOfPath(a.path).localeCompare(llrIdOfPath(b.path))).map((r) => {
    const id = llrIdOfPath(r.path);
    const parents = listOf(r.text, 'Parent');
    if (parents === undefined) unknownKeys.push({ record: r.path, key: 'Parent' });
    const parentStep: Step = parents === undefined ? { kind: 'unknown', why: 'Parent could not be read' }
      : hlrs === undefined ? { kind: 'unknown', why: 'the HLR line of task.md could not be read' }
        : parents.some((p) => hlrs.some((h) => sameId(p, h))) ? { kind: 'linked' } : { kind: 'missing' };
    const code = codeRead.filter((c) => textNamesId(c.text, id)).map((c) => c.path).sort();
    const codeStep: Step = code.length > 0 ? { kind: 'linked' }
      : changeUnknown !== undefined ? { kind: 'unknown', why: `the change could not be read: ${changeUnknown}` }
        : codeUnread.length > 0 ? { kind: 'unknown', why: `${codeUnread.map((c) => `${c.path} (${c.unreadable})`).join(', ')} could not be read` }
          : { kind: 'missing' };
    const tests = input.testLinks.byLlr.get(id) ?? [];
    const testStep: Step = input.testLinks.tests === undefined ? { kind: 'unknown', why: 'Tests could not be read' } : tests.length > 0 ? { kind: 'linked' } : { kind: 'missing' };
    const flagged = flaggedDerived(linesOutsideFences(r.text).map((l) => l.text).join('\n'));
    return { id, path: r.path, parents, parentStep, code, codeStep, tests, testStep, flagged };
  });

  // ---- HLR rows (LLR-051 correction: a possible member makes the step unknown only when it could name the HLR)
  const hlrRows: HlrRow[] = (hlrs ?? []).map((h) => {
    if (llrRows.some((r) => r.parents?.some((p) => sameId(p, h)))) return { id: h, step: { kind: 'linked' } };
    const could: string[] = [];
    for (const r of llrRows) if (r.parents === undefined) could.push(`${r.path} (Parent)`);
    for (const p of possibleMembers) {
      const pp = p.text === undefined ? undefined : listOf(p.text, 'Parent');
      if (p.text === undefined) could.push(`${p.path} (file)`);
      else if (pp === undefined) { could.push(`${p.path} (Task, Parent)`); unknownKeys.push({ record: p.path, key: 'Parent' }); }
      else if (pp.some((x) => sameId(x, h))) could.push(`${p.path} (Task)`);
    }
    if (llrUnlisted !== undefined) could.push(llrUnlisted);
    return { id: h, step: could.length > 0 ? { kind: 'unknown', why: `not read: ${could.join(', ')}` } : { kind: 'missing' } };
  });

  // ---- derived items (LLR-052 and its correction)
  const derived: DerivedEntry[] = [];
  for (const r of llrRows) if (r.flagged) derived.push({ kind: 'derived requirement', location: r.path, path: r.path, state: 'flagged derived', note: `Parent ${r.parents?.join(', ') ?? 'unknown'}`, id: r.id });
  for (const r of llrRows) if (r.parentStep.kind === 'missing') derived.push({ kind: 'requirement with no parent', location: r.path, path: r.path, state: r.flagged ? 'flagged derived' : 'not flagged derived', note: `Parent ${r.parents!.join(', ') || 'none'}`, id: r.id });

  const memberIds = llrRows.map((r) => r.id);
  if (changeUnknown !== undefined) derived.push({ kind: 'code with no requirement of the task', location: '(the change)', path: '', state: 'unknown', note: `the change could not be read: ${changeUnknown}` });
  for (const c of [...codeRead, ...codeUnread].sort((a, b) => a.path.localeCompare(b.path))) {
    if ('unreadable' in c) { derived.push({ kind: 'code with no requirement of the task', location: `${c.path}:1`, path: c.path, state: 'unknown', note: `could not be read (${c.unreadable})` }); continue; }
    if (textNamesId(c.text, T) || memberIds.some((id) => textNamesId(c.text, id))) continue;
    const maybe = possibleMembers.filter((p) => textNamesId(c.text, p.id));
    if (maybe.length > 0) derived.push({ kind: 'code with no requirement of the task', location: `${c.path}:1`, path: c.path, state: 'unknown', note: `it names ${maybe.map((p) => `${p.id} (${p.path}: ${p.text === undefined ? 'file could not be read' : 'Task could not be read'})`).join(', ')}` });
    else if (llrUnlisted !== undefined) derived.push({ kind: 'code with no requirement of the task', location: `${c.path}:1`, path: c.path, state: 'unknown', note: llrUnlisted });
    else derived.push({ kind: 'code with no requirement of the task', location: `${c.path}:1`, path: c.path, state: flaggedDerived(c.text) ? 'flagged derived' : 'not flagged derived' });
  }

  const { ids, unlisted } = requirementIds(depth.requirementFiles);
  const idList = [...ids];
  if (changeUnknown !== undefined) derived.push({ kind: 'test with no requirement', location: '(the changed test files)', path: '', state: 'unknown', note: `the change could not be read: ${changeUnknown}; the files of Tests were read` });
  for (const [path, tc] of [...depth.testCases].sort(([a], [b]) => a.localeCompare(b))) {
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

  return { task: T, level: input.level, baseline: depth.baseline, hlrs, hlrRows, llrRows, possibleMembers: possibleMembers.map(({ id, path, why }) => ({ id, path, why })), testLinks: input.testLinks, changeUnknown, derived, unknownKeys };
}

/** The entries `asdlc trace` lists under "Derived" that count as derived items (not "no test case found"). */
export const derivedCount = (t: DepthTrace): number => t.derived.filter((d) => d.state !== 'no test case found').length;

/**
 * LLR-053: the findings the depth adds to LLR-011's, by level, and why the check is `unknown` when no finding is
 * given. Ids are without the task prefix (`find` adds it).
 */
export function depthFindings(t: DepthTrace): { findings: { id: string; text: string }[]; unknown: string[] } {
  const findings: { id: string; text: string }[] = [];
  const unknown: string[] = [];
  for (const h of t.hlrRows) {
    if (h.step.kind === 'missing') findings.push({ id: `trace:hlr:${h.id}`, text: `${h.id} is refined by no LLR of ${t.task}` });
    else if (h.step.kind === 'unknown') unknown.push(`${h.id}: ${h.step.why}`);
  }
  if (t.hlrs === undefined) unknown.push('the HLR line of task.md could not be read');
  for (const r of t.llrRows) {
    if (r.codeStep.kind === 'missing') findings.push({ id: `trace:nocode:${r.id}`, text: `${r.id} is named by no changed source file of ${t.task}` });
    else if (r.codeStep.kind === 'unknown') unknown.push(`${r.id}: ${r.codeStep.why}`);
    if (r.parentStep.kind === 'unknown') unknown.push(`${r.id}: ${r.parentStep.why}`);
  }
  if (t.possibleMembers.length > 0) unknown.push(`the LLR set is incomplete: ${t.possibleMembers.map((p) => `${p.id} (${p.why})`).join(', ')}`);
  if (t.level === 'A') {
    const byFile = new Map<string, string[]>();
    for (const d of t.derived) {
      if (d.state === 'unknown') { unknown.push(`${d.location}: ${d.note ?? 'unknown'}`); continue; }
      if (d.state !== 'not flagged derived') continue;
      if (d.kind === 'test with no requirement') byFile.set(d.path, [...(byFile.get(d.path) ?? []), d.location.slice(d.path.length + 1)]);
      else if (d.kind === 'code with no requirement of the task') findings.push({ id: `trace:code:${d.path}`, text: `${d.path} is a changed source file that names no requirement of ${t.task} and is not flagged DERIVED` });
      else if (d.kind === 'requirement with no parent') findings.push({ id: `trace:parent:${d.id}`, text: `${d.id}'s Parent (${d.note?.replace(/^Parent /, '')}) names no HLR of ${t.task}, and it is not flagged DERIVED` });
    }
    for (const [path, cases] of byFile) findings.push({ id: `trace:test:${path}`, text: `${path} holds test cases with no requirement, not flagged DERIVED: ${cases.map((c) => `line ${c}`).join('; ')}` });
  }
  return { findings, unknown };
}

/** LLR-053: the `pass` detail at B and A (DDD-007 D-5 wording). */
export function depthPassDetail(t: DepthTrace): string {
  const chain = t.llrRows.map((r) => `${r.id} → ${r.code.join(', ') || 'none'} → ${r.tests.join(', ') || 'none'}`).join('; ') || 'no LLR';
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

export function renderDepthTrace(t: DepthTrace): string {
  const tl = t.testLinks;
  const title = t.level === 'B' ? 'level B: HLR → LLR → code → test' : 'level A: both directions';
  const rows = [
    `| ${t.task} (the task) | ${t.hlrs === undefined ? 'unknown' : cell(t.hlrs.join(', ') || 'none')} | — | ${tl.tests === undefined ? 'unknown (Tests could not be read)' : cell(tl.tests.join(', ') || 'none')} | ${tl.tests === undefined ? 'unknown' : tl.tests.length > 0 ? 'linked' : 'unlinked'} |`,
    ...t.llrRows.map((r) => `| ${r.id} | ${r.parents === undefined ? 'unknown' : cell(r.parents.join(', ') || 'none')} | ${cell(r.code.join(', ') || 'none')} | ${tl.tests === undefined ? 'unknown' : cell(r.tests.join(', ') || 'none')} | ${cell(chainState(r, t.task))} |`),
    ...t.possibleMembers.map((p) => `| ${p.id} (${p.why}) | unknown | — | ${cell((tl.byLlr.get(p.id) ?? []).join(', ') || 'none')} | unknown |`),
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
    ...(tl.missingTests.length > 0 ? ['', `Listed in Tests and missing: ${tl.missingTests.join(', ')}`] : []),
    ...(t.possibleMembers.length > 0 ? ['', `The requirement set is incomplete: ${t.possibleMembers.map((p) => p.path).join(', ')} (→ bookkeeper).`] : []),
    '',
    '## Derived (reported upward)',
    '',
    ...derived,
    '',
  ].join('\n');
}
