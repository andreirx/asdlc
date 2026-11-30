/**
 * The gate's policy, pure (PROCESS.md §5; LLR-009 … LLR-013). `tools/gate` reads the files and git and hands the
 * facts in; this module decides each check's result, the findings and their severity, and what is unknown. It
 * reads no file and calls no process, so every rule is tested without a repository.
 *
 * A check has one of five results. `unknown` is what a record that could not be read gives: it is listed for the
 * bookkeeper and is never a finding (brief §4). `pending` is evidence a transition the task has not taken yet
 * would need: its absence is not a defect.
 *
 * @module core
 * @maturity PROTOTYPE
 */

import { headerList, headerValue, readHeader } from './record.js';
import { legalTransitions, TRANSITIONS, type Level, type State } from './task.js';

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
  /** The files `task.md` names in `Tests`: text, or `undefined` when the file does not exist. */
  readonly tests: ReadonlyMap<string, string | undefined>;
  /** `<baseline>+<content>` of the tree over `Files`; `undefined` when `Files` could not be read. */
  readonly currentCandidate: string | undefined;
  /** `reviews/R-<T>-<n>.md` and `reviews/V-trace-<T>-<n>.md`. */
  readonly reviews: readonly RecordText[];
  readonly traceVerifications: readonly RecordText[];
  /** `tasks/<T>/runs/*.md`. */
  readonly runs: readonly RecordText[];
  readonly report: RecordText | undefined;
  /** Of the evidence paths `reportEvidencePaths` named, the ones that exist. */
  readonly existingEvidence: ReadonlySet<string>;
  /** Files under `process/input/` modified, deleted or renamed by an agent run window or in the tree; `undefined`: git could not tell. */
  readonly inputChanges: readonly InputChange[] | undefined;
  readonly decisions: readonly RecordText[];
  readonly waivers: readonly RecordText[];
}

export interface InputChange { readonly path: string; readonly how: string }

export interface GateResult {
  readonly task: string;
  readonly state: State | undefined;
  readonly level: Level | undefined;
  readonly candidate: string | undefined;
  readonly checks: readonly Check[];
  readonly findings: readonly Finding[];
  readonly unknown: readonly UnknownKey[];
  readonly stale: readonly string[];
  readonly next: readonly string[];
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
const BARE_TXT = /`([^`/\s]+\.txt)`/g;
const trimPath = (p: string): string => p.replace(/[.,;:]+$/, '');
/** Full output paths a text names; a path ending in `/` names a folder, which is not a stored output. */
const fullPaths = (text: string): string[] => [...text.matchAll(FULL_PATH)].map((m) => trimPath(m[0])).filter((p) => !p.endsWith('/'));

/** Evidence a line of the report names: full paths under `verification/outputs/`, and backticked `*.txt` names read under `outputs/<T>/`. */
export function lineEvidence(line: string, task: string): string[] {
  const out = fullPaths(line);
  for (const m of line.matchAll(BARE_TXT)) out.push(`${OUTPUTS}${task}/${m[1]}`);
  return [...new Set(out)];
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

// ---------------------------------------------------------------- the gate

/** The B/A checks this gate does not implement yet; listed, never a finding. */
const NOT_YET_BA = ['req-verifier record', 'coverage of changed lines', 'design note', 'challenge and rebuttal', 'config parity', 'failure modes', 'level against dependency reach'];

export function evaluateGate(f: GateFacts): GateResult {
  const T = f.task;
  const checks: Check[] = [];
  const raw: Omit<Finding, 'waivedBy'>[] = [];
  const unknown: UnknownKey[] = [];
  const stale: string[] = [];
  const status = readHeader(f.status.text);
  const state = (headerValue(status, 'State') ?? '').toLowerCase() as State;
  const level = (headerValue(status, 'Level') ?? '').toUpperCase() as Level;
  const validState = TRANSITIONS.some((t) => t.from === state || t.to === state);
  const validLevel = ['D', 'C', 'B', 'A'].includes(level);
  if (!validState) unknown.push({ record: f.status.path, key: 'State' });
  if (!validLevel) unknown.push({ record: f.status.path, key: 'Level' });
  if (!validState || !validLevel) {
    return { task: T, state: validState ? state : undefined, level: validLevel ? level : undefined, candidate: f.currentCandidate, checks: [{ name: 'all', criterionOf: 'any', result: 'unknown', detail: 'State or Level could not be read: nothing is evaluated' }], findings: [], unknown, stale, next: [] };
  }

  const has = (target: State): boolean => reached(state, target, level);
  const sev = (target: State): Severity => (has(target) ? 'blocking' : 'open');
  const check = (name: string, criterionOf: State | 'any', result: CheckResult, detail: string): void => { checks.push({ name, criterionOf, result, detail }); };
  const find = (id: string, target: State | 'any', text: string): void => { raw.push({ id: `${T}:${id}`, severity: target === 'any' ? 'open' : sev(target), text }); };
  const C_PLUS = level !== 'D';

  const taskHeader = f.taskRecord ? readHeader(f.taskRecord.text) : undefined;
  const taskPath = f.taskRecord?.path ?? `process/output/tasks/${T}/task.md`;

  // ---- proposed → specified (C, B, A): acceptance criteria, an HLR link, LLRs
  if (C_PLUS) {
    const missing: string[] = [];
    let anyUnknown = false;
    if (!f.taskRecord || !hasAcceptanceProse(f.taskRecord.text)) missing.push('acceptance criteria in task.md');
    if (taskHeader && headerValue(taskHeader, 'HLR') === undefined) { unknown.push({ record: taskPath, key: 'HLR' }); anyUnknown = true; }
    if (f.llrs.length === 0) missing.push('an LLR whose Task is this task');
    if (missing.length > 0 && has('specified')) { for (const m of missing) find(`specified:${m.startsWith('an LLR') ? 'llrs' : 'acceptance'}`, 'specified', `state ${state} without ${m}`); check('spec', 'specified', 'finding', `missing: ${missing.join('; ')}`); }
    else if (missing.length > 0) check('spec', 'specified', 'pending', `not yet: ${missing.join('; ')}`);
    else check('spec', 'specified', anyUnknown ? 'unknown' : 'pass', `${f.llrs.length} LLR(s): ${f.llrs.map((r) => llrIdOf(r.path)).join(', ')}${anyUnknown ? '; HLR link unknown' : ''}`);
  }

  // ---- → built: the test report, a recorded candidate, every claim on a stored output
  const builderRuns = f.runs.filter((r) => (headerValue(readHeader(r.text), 'Role') ?? '').toLowerCase() === 'builder');
  const recordedCandidate = [...builderRuns].reverse().map((r) => headerValue(readHeader(r.text), 'Candidate')).find((c) => c !== undefined)
    ?? (f.report ? /^\s*Candidate:\s*(\S+)/m.exec(f.report.text)?.[1] : undefined);
  if (!f.report) {
    if (has('built')) { find('built:report', 'built', `state ${state} without the builder's test report (build-progress.md)`); check('report', 'built', 'finding', 'no build-progress.md'); }
    else check('report', 'built', 'pending', 'no test report yet');
  } else check('report', 'built', 'pass', f.report.path);
  if (C_PLUS) {
    if (recordedCandidate !== undefined) check('candidate recorded', 'built', 'pass', recordedCandidate);
    else if (has('built')) { find('built:candidate', 'built', `state ${state} without a recorded candidate (builder run record or report)`); check('candidate recorded', 'built', 'finding', 'none recorded'); }
    else check('candidate recorded', 'built', 'pending', 'none recorded yet');
  }

  if (f.report) {
    const lines = f.report.text.split('\n');
    const labeled = lines.some((l) => LABEL.test(l));
    const bad: string[] = [];
    lines.forEach((line, i) => {
      if (!/\bEXECUTED\b/.test(line)) return;
      const ev = lineEvidence(line, T);
      if (!ev.some((p) => f.existingEvidence.has(p))) { bad.push(`line ${i + 1}`); find(`evidence:line-${i + 1}`, 'built', `report line ${i + 1} claims EXECUTED with no stored output that exists${ev.length > 0 ? ` (named: ${ev.join(', ')})` : ''}: ${line.trim().slice(0, 160)}`); }
    });
    for (const p of new Set(fullPaths(f.report.text))) {
      if (!f.existingEvidence.has(p)) { bad.push(p); find(`evidence:${p}`, 'built', `the report names ${p}, which does not exist`); }
    }
    if (!labeled) { unknown.push({ record: f.report.path, key: 'evidence labels (EXECUTED / OBSERVED / INFERRED / NOT RUN)' }); check('evidence', 'built', 'unknown', 'the report labels no claim'); }
    else check('evidence', 'built', bad.length > 0 ? 'finding' : 'pass', bad.length > 0 ? `without a stored output: ${bad.join(', ')}` : 'every EXECUTED claim names a stored output that exists');
  } else check('evidence', 'built', has('built') ? 'finding' : 'pending', 'no report');

  // ---- no agent edit under process/input/ (a defect whenever it is seen)
  if (f.inputChanges === undefined) check('input', 'built', 'unknown', 'git could not list the changes under process/input/');
  else {
    const seen = new Set<string>();
    for (const c of f.inputChanges) { if (seen.has(c.path)) continue; seen.add(c.path); find(`input:${c.path}`, 'built', `${c.path} ${c.how}`); }
    check('input', 'built', seen.size > 0 ? 'finding' : 'pass', seen.size > 0 ? [...seen].join(', ') : 'no file under process/input/ modified, deleted or renamed');
  }

  // ---- task → test trace (C+), from built on
  const tl = traceLinks(f);
  if (!C_PLUS) check('trace', 'verified', 'not evaluated', 'not required at level D');
  else if (!has('built')) check('trace', 'verified', 'pending', 'evaluated from built on');
  else if (tl.tests === undefined) { unknown.push({ record: taskPath, key: 'Tests' }); check('trace', 'verified', 'unknown', 'Tests could not be read'); }
  else {
    const before = raw.length;
    for (const p of tl.missingTests) find(`trace:missing:${p}`, 'verified', `${p} is listed in Tests and does not exist`);
    if (tl.tests.length - tl.missingTests.length === 0) find('trace:task', 'verified', 'Tests names no test file that exists: the task has no test');
    for (const l of tl.llrs) if (l.tests.length === 0) find(`trace:${l.id}`, 'verified', `${l.id} is named by no test file listed in Tests`);
    check('trace', 'verified', raw.length > before ? 'finding' : 'pass', tl.llrs.map((l) => `${l.id} → ${l.tests.join(', ') || 'none'}`).join('; ') || 'no LLR');
  }

  // ---- judging records: bound to the current candidate
  const judged = (records: readonly RecordText[], success: string, name: string, target: State): RecordText | undefined => {
    let current: RecordText | undefined; let unreadable = false;
    for (const r of records) {
      const h = readHeader(r.text);
      const result = headerValue(h, 'Result')?.toLowerCase(); const cand = headerValue(h, 'Candidate');
      if (result === undefined) unknown.push({ record: r.path, key: 'Result' });
      if (cand === undefined) unknown.push({ record: r.path, key: 'Candidate' });
      if (result === undefined || cand === undefined || f.currentCandidate === undefined) { unreadable = true; continue; }
      if (cand !== f.currentCandidate) { stale.push(`${r.path} (names ${cand})`); continue; }
      if (result === success) current = r;
    }
    if (current) check(name, target, 'pass', `${current.path}, Result ${success}, current candidate`);
    else if (unreadable) check(name, target, 'unknown', f.currentCandidate === undefined ? 'the current candidate is unknown (Files could not be read)' : 'a record\'s Result or Candidate could not be read');
    else if (has(target)) { find(`${target}:${name}`, target, `state ${state} without a ${name} record with Result ${success} for the current candidate`); check(name, target, 'finding', 'none for the current candidate'); }
    else check(name, target, 'pending', 'none for the current candidate yet');
    return current;
  };
  judged(f.reviews, 'approved', 'review', 'reviewed');

  // ---- independence (C+: a separate session) of each review that names the current candidate
  if (C_PLUS) {
    const builderIds = new Set<string>(builderRuns.map((r) => conversationId(headerValue(readHeader(r.text), 'Conversation'))).filter((x): x is string => x !== undefined));
    const statusBuilder = headerValue(status, 'Builder conversation');
    if (statusBuilder && statusBuilder.toLowerCase() !== 'none') builderIds.add(statusBuilder);
    const judgedNow = f.reviews.filter((r) => f.currentCandidate !== undefined && headerValue(readHeader(r.text), 'Candidate') === f.currentCandidate);
    const results: string[] = [];
    let anyFinding = false; let anyUnknown = false;
    for (const r of judgedNow) {
      const rid = idOf(r.path);
      const placer = f.runs.find((run) => placedRecord(run.text) === r.path);
      if (!placer) { anyFinding = true; find(`independence:${rid}`, 'reviewed', `independence not shown: no run record placed ${r.path}`); results.push(`${rid}: not shown`); continue; }
      const h = readHeader(placer.text);
      const role = headerValue(h, 'Role')?.toLowerCase();
      const conv = conversationId(headerValue(h, 'Conversation'));
      if (role !== undefined && role !== 'reviewer') { anyFinding = true; find(`independence:${rid}`, 'reviewed', `self-review: ${r.path} was placed by a ${role} run (${placer.path})`); results.push(`${rid}: placed by ${role}`); continue; }
      if (role === undefined) unknown.push({ record: placer.path, key: 'Role' });
      if (conv === undefined) { unknown.push({ record: placer.path, key: 'Conversation' }); anyUnknown = true; results.push(`${rid}: conversation unknown`); continue; }
      if (builderIds.has(conv)) { anyFinding = true; find(`independence:${rid}`, 'reviewed', `self-review: ${placer.path} ran in conversation ${conv}, a builder conversation of ${T}`); results.push(`${rid}: builder conversation`); continue; }
      results.push(`${rid}: separate session ${conv}`);
    }
    check('independence', 'reviewed', anyFinding ? 'finding' : anyUnknown ? 'unknown' : judgedNow.length === 0 ? 'not evaluated' : 'pass', results.join('; ') || 'no review names the current candidate');
  } else check('independence', 'reviewed', 'not evaluated', 'not required at level D (a sampled note counts)');

  check('impact set', 'reviewed', 'not evaluated', '`impact` does not exist yet (T-006): whether the review addresses every impact-set item is not checked');

  if (C_PLUS) judged(f.traceVerifications, 'verified', 'trace-verification', 'verified');

  // ---- → accepted: the human gate the level requires
  const gateWord = level === 'D' ? undefined : 'merge';
  if (gateWord) {
    const dec = f.decisions.find((d) => approvesMerge(headerValue(readHeader(d.text), 'Rules'), T));
    if (dec) check('acceptance', 'accepted', 'pass', `${dec.path}`);
    else if (has('accepted')) { find('acceptance', 'accepted', `state accepted without a decision whose Rules hold "gate ${T} merge approved"`); check('acceptance', 'accepted', 'finding', 'no decision approves the merge'); }
    else check('acceptance', 'accepted', 'pending', `a human decision "Rules: gate ${T} merge approved"`);
  }

  if (level === 'B' || level === 'A') for (const n of NOT_YET_BA) check(n, 'any', 'not evaluated', `level ${level} check, T-006`);

  // ---- waivers
  const waiverOf = new Map<string, string>();
  for (const w of f.waivers) {
    const id = headerValue(readHeader(w.text), 'Finding');
    if (id === undefined) unknown.push({ record: w.path, key: 'Finding' });
    else if (!waiverOf.has(id)) waiverOf.set(id, idOf(w.path));
  }
  const findings: Finding[] = raw.map((x) => { const w = waiverOf.get(x.id); return w ? { ...x, waivedBy: w } : x; });

  const next = legalTransitions(state, level).map((t) => `${t.from} → ${t.to}: ${t.exit}`);
  return { task: T, state, level, candidate: f.currentCandidate, checks, findings, unknown, stale, next };
}

/** `--enforce`: 1 when a finding is not waived; 0 otherwise. `unknown` never counts. */
export function enforcedExit(r: GateResult): number {
  return r.findings.some((x) => x.waivedBy === undefined) ? 1 : 0;
}

// ---------------------------------------------------------------- task → test trace (LLR-011)

export interface TraceLinks {
  /** `Tests` of task.md; `undefined` when it could not be read. */
  readonly tests: readonly string[] | undefined;
  readonly missingTests: readonly string[];
  readonly llrs: readonly { readonly id: string; readonly path: string; readonly tests: readonly string[] }[];
}

/** The declared links: an LLR is linked to a listed test file that names its id. */
export function traceLinks(f: Pick<GateFacts, 'taskRecord' | 'llrs' | 'tests'>): TraceLinks {
  const h = f.taskRecord ? readHeader(f.taskRecord.text) : undefined;
  const tests = h && headerValue(h, 'Tests') !== undefined ? headerList(h, 'Tests') : undefined;
  const present = (tests ?? []).filter((p) => f.tests.get(p) !== undefined);
  const missingTests = (tests ?? []).filter((p) => f.tests.get(p) === undefined);
  const llrs = f.llrs.map((r) => {
    const id = llrIdOf(r.path);
    const re = new RegExp(`\\b${id}\\b`);
    return { id, path: r.path, tests: present.filter((p) => re.test(f.tests.get(p) ?? '')) };
  }).sort((a, b) => a.id.localeCompare(b.id));
  return { tests, missingTests, llrs };
}

// ---------------------------------------------------------------- rendering

const cell = (s: string): string => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');

export function renderGate(r: GateResult, evaluated: string): string {
  const out: string[] = [
    `# Gate — ${r.task}`,
    '',
    `Evaluated ${evaluated} by \`asdlc gate\`; this file is rewritten at each run.`,
    `State ${r.state ?? 'unknown'} · Level ${r.level ?? 'unknown'} · current candidate ${r.candidate ?? 'unknown'}`,
    '',
    '## Checks',
    '',
    '| Check | Criterion of | Result | Detail |',
    '|---|---|---|---|',
    ...r.checks.map((c) => `| ${cell(c.name)} | ${c.criterionOf} | ${c.result} | ${cell(c.detail)} |`),
    '',
    '## Findings',
    '',
    ...(r.findings.length === 0 ? ['None.'] : r.findings.map((x) => `- \`${x.id}\` — ${x.severity}${x.waivedBy ? ` — waived by ${x.waivedBy}` : ''} — ${x.text}`)),
  ];
  if (r.unknown.length > 0) out.push('', '## Unknown → bookkeeper', '', ...r.unknown.map((u) => `- ${u.record}: ${u.key}`));
  if (r.stale.length > 0) out.push('', '## Stale records (another candidate)', '', ...r.stale.map((s) => `- ${s}`));
  if (r.next.length > 0) out.push('', '## Next', '', ...r.next.map((n) => `- ${n}`));
  return `${out.join('\n')}\n`;
}

export function renderTrace(task: string, t: TraceLinks): string {
  const rows = [
    `| ${task} (the task) | ${t.tests === undefined ? 'unknown (Tests could not be read)' : cell(t.tests.filter((p) => !t.missingTests.includes(p)).join(', ') || 'none')} | ${t.tests === undefined ? 'unknown' : t.tests.length - t.missingTests.length > 0 ? 'linked' : 'unlinked'} |`,
    ...t.llrs.map((l) => (t.tests === undefined ? `| ${l.id} | unknown (Tests could not be read) | unknown |` : `| ${l.id} | ${cell(l.tests.join(', ') || 'none')} | ${l.tests.length > 0 ? 'linked' : 'unlinked'} |`)),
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
    '',
  ].join('\n');
}
