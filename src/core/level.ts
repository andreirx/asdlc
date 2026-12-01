/**
 * The level's policy, pure (LLR-036 … LLR-040, DDD-003). `tools/level` reads the scope's paths, the source facts,
 * `levels.md` and the failure-modes files and hands them in as plain data (`LevelInput`); this module decides which
 * modules the scope names, what each rule of `levels.md` gives, the severities, the proposal and whether it is a lower
 * bound, the comparison with the recorded level and the lowering decisions, and renders the text. It reads no file and
 * calls no process. `asdlc level` and the gate's `level` check both call it: one computation, two callers (LLR-040).
 *
 * One rule closes the class of a level too low in silence (LLR-038): what the tool cannot read is never taken as
 * "nothing there". It makes the proposal "at least" (naming the item and the highest level it could give) or unknown.
 *
 * @module core
 * @maturity PROTOTYPE
 */

import { buildGraph, byString, foldPath, graphModuleOf, hasSourceExtension, incompleteItemCount, isRelativeSpecifier, isTestFile, resolveRelative, SCOPE, type DepGraph, type SourceFacts } from './depgraph.js';
import { failureModesFileOf } from './impact.js';
import { headerValue, linesOutsideFences, readHeader, textNamesId } from './record.js';
import { LEVELS, type Level } from './task.js';

// ---------------------------------------------------------------- input

/** A path of the task's `Files`, with whether it is an existing directory under the root (LLR-035, LLR-036). */
export interface ScopePath {
  readonly given: string;
  readonly isExistingDirectory: boolean;
}

/** What a read of a human file found: the text, a confirmed absence, or why it could not be read. */
export type FileRead = { readonly kind: 'text'; readonly text: string } | { readonly kind: 'absent' } | { readonly kind: 'unreadable'; readonly reason: string };

/** Everything the proposal needs, as facts `tools/level` gathered (DDD-003 D-2: a failed read is a fact here). */
export interface LevelInput {
  /** The words of `task.md`'s `Files`; `undefined`: `task.md` is absent or names no `Files`. */
  readonly scope: readonly ScopePath[] | undefined;
  readonly source: SourceFacts;
  /** `process/input/levels.md`. */
  readonly levelsFile: FileRead;
  /** The failure-modes file of each touched module (`failureModesFilesToRead`), by repository path. */
  readonly failureModes: ReadonlyMap<string, FileRead>;
}

const LEVELS_FILE = 'process/input/levels.md';
const rank = (l: Level): number => LEVELS.indexOf(l);
const highest = (ls: readonly Level[]): Level | undefined => ls.reduce<Level | undefined>((a, b) => (a === undefined || rank(b) > rank(a) ? b : a), undefined);
const sorted = (xs: Iterable<string>): string[] => [...xs].sort(byString);
const list = (xs: readonly string[]): string => (xs.length === 0 ? 'none' : xs.join(', '));
const dirOf = (path: string): string => graphModuleOf(path);

// ---------------------------------------------------------------- LLR-036: the change

/** What one scope path names (LLR-036 and its correction). */
export interface PathReading {
  readonly given: string;
  /** Existing graph modules the path names. */
  readonly modules: readonly string[];
  /** Modules a file path names that are not in the graph yet (LLR-036, correction: no source file there yet). */
  readonly newModules: readonly string[];
  /** Source files the path touches: the file itself, or every source file under the directory. */
  readonly touchedFiles: readonly string[];
  /** Why the path names no module, when it names none. */
  readonly none?: string;
}

const ENDS_AS_DIRECTORY = /(^|\/)\.{0,2}$/;
export const NAMES_NO_MODULE_NOW = 'names no module now; a source file written under it is judged when the tool runs again';

/**
 * LLR-036: the modules and source files a path of `Files` names. A directory (ending in `/`, `.` or `..`, or an existing
 * directory) names the graph modules at or below it; a source file that is not a test file names the module of its
 * directory, new or not; anything else names no module, with the reason. An absolute path, or one that leaves the
 * root, names nothing (`foldPath` does not reject a leading `/`, so this function does: B-T-024-1, D-3).
 */
export function scopePathNames(path: ScopePath, modules: readonly string[], sourceFiles: readonly string[]): PathReading {
  const given = path.given;
  const empty = { given, modules: [], newModules: [], touchedFiles: [] };
  if (given.startsWith('/')) return { ...empty, none: 'an absolute path; it names nothing in the repository' };
  const p = foldPath(given);
  if (p === undefined) return { ...empty, none: 'it leaves the repository' };
  if (ENDS_AS_DIRECTORY.test(given) || path.isExistingDirectory || p === '.') {
    const inDir = (x: string): boolean => p === '.' || x === p || x.startsWith(`${p}/`);
    const named = modules.filter(inDir);
    const files = sourceFiles.filter((f) => p === '.' || f.startsWith(`${p}/`));
    return named.length === 0 ? { ...empty, none: NAMES_NO_MODULE_NOW } : { given, modules: named, newModules: [], touchedFiles: sorted(files) };
  }
  if (!hasSourceExtension(p)) return { ...empty, none: 'not a source file' };
  if (isTestFile(p)) return { ...empty, none: 'a test file' };
  const m = dirOf(p);
  return modules.includes(m) ? { given, modules: [m], newModules: [], touchedFiles: [p] } : { given, modules: [], newModules: [m], touchedFiles: [p] };
}

/** The touched modules (existing and new) of a scope, in order, and each path's reading. */
export function readScope(scope: readonly ScopePath[], graph: DepGraph, sourceFiles: readonly string[]): { readonly paths: readonly PathReading[]; readonly touched: readonly string[]; readonly newModules: ReadonlySet<string> } {
  const paths = scope.map((p) => scopePathNames(p, graph.modules, sourceFiles));
  const newModules = new Set(paths.flatMap((r) => r.newModules));
  return { paths, touched: sorted(new Set(paths.flatMap((r) => [...r.modules, ...r.newModules]))), newModules };
}

/**
 * The failure-modes files `tools/level` must read: one per first segment of the touched modules (LLR-037 "Which
 * file", `failureModesFileOf`). Empty when there is no scope or no graph.
 */
export function failureModesFilesToRead(scope: readonly ScopePath[] | undefined, source: SourceFacts): string[] {
  if (scope === undefined || source.kind !== 'read') return [];
  const { touched } = readScope(scope, buildGraph(source), source.sourceFiles);
  return sorted(new Set(touched.map(failureModesFileOf).filter((f): f is string => f !== undefined)));
}

// ---------------------------------------------------------------- LLR-037: severity

/** The severity a failure-modes file gives (LLR-037 and its corrections). */
export type SeverityRead =
  | { readonly kind: 'exact'; readonly level: Level; readonly notes: readonly string[] }
  | { readonly kind: 'at-least'; readonly level: Level; readonly why: readonly string[]; readonly notes: readonly string[] }
  | { readonly kind: 'unknown'; readonly reason: string; readonly notes: readonly string[] };

const HEADING = /^#{2,6}[ \t]/;
const SEVERITY_LINE = /^[ \t]*(?:(?:[-*+]|\d+\.)[ \t]+)?(?:\*\*|_)?severity(?:\*\*|_)?[ \t]*:(.*)$/i;
const SEVERITY_VALUE = /^([abcd])(?:$|[ .,;(—])/i;

/** A severity line's value, read (`B`), or `undefined` when the line is a severity line that cannot be read. */
function severityValue(raw: string): Level | undefined {
  const v = raw.replace(/^[\s*_]+|[\s*_]+$/g, '');
  const m = SEVERITY_VALUE.exec(v);
  return m ? (m[1]!.toUpperCase() as Level) : undefined;
}

interface Section { readonly heading: string; readonly line: number; readonly readable: Level[]; readonly unreadable: number[] }

/**
 * LLR-037: the severity of a failure-modes file's text. Exact only when every failure-mode section (a `##`…`######`
 * heading) holds a readable `Severity` line and none holds an unreadable one; otherwise "at least" the worst read, each
 * section that lacks one named; unknown when nothing readable is there. Fenced code is left out.
 */
export function readSeverity(text: string): SeverityRead {
  const lines = linesOutsideFences(text);
  const sections: Section[] = [];
  const outsideReadable: Level[] = [];
  const outsideUnreadable: number[] = [];
  const outsideLines: number[] = [];
  for (const { line, text: t } of lines) {
    if (HEADING.test(t)) { sections.push({ heading: t.trim(), line, readable: [], unreadable: [] }); continue; }
    const m = SEVERITY_LINE.exec(t);
    if (!m) continue;
    const v = severityValue(m[1]!);
    const at = sections[sections.length - 1];
    if (at === undefined) { outsideLines.push(line); if (v !== undefined) outsideReadable.push(v); else outsideUnreadable.push(line); continue; }
    if (v !== undefined) at.readable.push(v); else at.unreadable.push(line);
  }
  const named = (s: Section): string => `"${s.heading}" (line ${s.line})`;
  if (sections.length === 0) {
    const worst = highest(outsideReadable);
    const unread = outsideUnreadable.map((n) => `line ${n}: a Severity line that cannot be read`);
    if (worst === undefined) return { kind: 'unknown', reason: unread.length > 0 ? `no failure-mode heading, and no readable Severity line (${unread.join('; ')})` : 'no failure-mode heading and no Severity line', notes: [] };
    return { kind: 'at-least', level: worst, why: ['the file has no failure-mode heading (DEC-020)', ...unread], notes: [] };
  }
  const notes = [
    ...outsideLines.map((n) => `line ${n}: a Severity line outside any failure mode, not counted`),
    ...sections.filter((s) => s.readable.length > 1).map((s) => `${named(s)}: more than one Severity line; the worst counts`),
  ];
  const worst = highest(sections.flatMap((s) => s.readable));
  const why = sections.flatMap((s) => {
    if (s.readable.length === 0 && s.unreadable.length === 0) return [`${named(s)}: no Severity line`];
    return s.unreadable.map((n) => `${named(s)}: line ${n}, a Severity line that cannot be read`);
  });
  if (worst === undefined) return { kind: 'unknown', reason: `no readable Severity line in any failure mode (${why.join('; ')})`, notes };
  return why.length === 0 ? { kind: 'exact', level: worst, notes } : { kind: 'at-least', level: worst, why, notes };
}

// ---------------------------------------------------------------- LLR-038: rule 1

/** The `irreversible:` list of `levels.md` (LLR-038), and the items in parentheses that are not paths. */
export function irreversibleItems(text: string): { readonly found: boolean; readonly items: readonly string[]; readonly placeholders: readonly string[] } {
  const lines = linesOutsideFences(text).map((l) => l.text);
  const at = lines.findIndex((l) => /^[ \t]*irreversible:[ \t]*$/i.test(l));
  if (at < 0) return { found: false, items: [], placeholders: [] };
  const items: string[] = [];
  const placeholders: string[] = [];
  for (const l of lines.slice(at + 1)) {
    const m = /^[ \t]*[-*+][ \t]+(.+?)[ \t]*$/.exec(l);
    if (!m) break;
    const item = m[1]!.replace(/^`(.*)`$/, '$1');
    if (/^\(.*\)$/.test(item)) placeholders.push(item); else items.push(item);
  }
  return { found: true, items, placeholders };
}

/** How a scope path and an `irreversible:` item overlap (LLR-038, round 4), or `undefined` when they do not. */
export function overlap(scopePath: string, item: string): 'equal' | 'under' | 'contains' | undefined {
  if (scopePath.startsWith('/') || item.startsWith('/')) return undefined;
  const a = foldPath(scopePath);
  const b = foldPath(item);
  if (a === undefined || b === undefined) return undefined;
  if (a === b) return 'equal';
  if (b === '.' || a.startsWith(`${b}/`)) return 'under';
  if (a === '.' || b.startsWith(`${a}/`)) return 'contains';
  return undefined;
}

// ---------------------------------------------------------------- LLR-038: the proposal

/** One reason that gave a level: its `levels.md` rule, or the failure-modes file. */
export interface Reason {
  readonly source: 'rule 1' | 'rule 3' | 'rule 4' | 'rule 5' | 'failure modes';
  readonly level: Level;
  readonly text: string;
}

/** Something the tool could not read that can raise the proposal, and the highest level it could give. */
export interface UnreadItem { readonly text: string; readonly couldGive: Level }

export type Proposal =
  | { readonly kind: 'level'; readonly level: Level; readonly lowerBound?: { readonly couldGive: Level; readonly items: readonly UnreadItem[] } } & ProposalFacts
  | { readonly kind: 'unknown'; readonly reason: string } & ProposalFacts;

export interface ProposalFacts {
  readonly reasons: readonly Reason[];
  /** Lines of "Facts read" (LLR-039). */
  readonly facts: readonly string[];
  /** The `Severity` keys the gate lists as unknown: failure-modes files whose severity is unknown or "at least". */
  readonly unknownSeverityFiles: readonly string[];
  /** Everything that made the proposal a lower bound or unknown. */
  readonly unknown: readonly string[];
}

export const NOT_JUDGED: readonly string[] = [
  'levels.md rule 2 (A), a dependency reach that crosses a product boundary: not judged; conception.md names no products in a form a tool reads',
  'levels.md rule 1 (A), the parts that are not paths (data migrations, payments, personal data, deployment, secrets): not judged',
];
const RULE3 = 'a change reaching more than one module (it touches two modules or more, or another module uses a touched module)';

/** The first file that imports one of `touched` through a relative import (rule 4), not counting a file importing itself. */
function firstImporter(source: Extract<SourceFacts, { kind: 'read' }>, touched: ReadonlySet<string>): { importer: string; imported: string } | undefined {
  const sources = new Set(source.sourceFiles);
  for (const file of sorted(source.imports.keys())) {
    for (const fact of source.imports.get(file) ?? []) {
      if (fact.specifier === null || !isRelativeSpecifier(fact.specifier)) continue;
      const target = resolveRelative(file, fact.specifier, sources);
      if (target !== undefined && target !== file && touched.has(target)) return { importer: file, imported: target };
    }
  }
  return undefined;
}

/** LLR-038: the proposed level of the change `input.scope` names, with its reasons. */
export function proposeLevel(input: LevelInput): Proposal {
  const reasons: Reason[] = [];
  const facts: string[] = [];
  const unknown: string[] = [];
  const unread: UnreadItem[] = [];
  const unknownSeverityFiles: string[] = [];

  // Rule 1: paths, judged whatever the graph says.
  if (input.levelsFile.kind === 'absent') facts.push(`${LEVELS_FILE}: not found; levels.md rule 1 gives nothing`);
  else if (input.levelsFile.kind === 'unreadable') facts.push(`${LEVELS_FILE}: could not be read (${input.levelsFile.reason}); levels.md rule 1 gives nothing`);
  else {
    const irr = irreversibleItems(input.levelsFile.text);
    if (!irr.found) facts.push(`${LEVELS_FILE}: no irreversible: line; levels.md rule 1 gives nothing`);
    else facts.push(`${LEVELS_FILE} irreversible: ${list(irr.items)}`);
    for (const p of irr.placeholders) facts.push(`${LEVELS_FILE} irreversible: ${p}: not read as a path (placeholder)`);
    for (const path of input.scope ?? []) {
      for (const item of irr.items) {
        const o = overlap(path.given, item);
        if (o === undefined) continue;
        const how = o === 'equal' ? 'the scope is the item' : o === 'under' ? 'the scope is under the item' : 'the scope contains the item';
        reasons.push({ source: 'rule 1', level: 'A', text: `levels.md rule 1 (A): ${path.given} and the irreversible: item ${item}: ${how}` });
      }
    }
  }
  const ruleOneA = reasons.some((r) => r.source === 'rule 1');
  const done = (base: { kind: 'unknown'; reason: string }): Proposal => {
    unknown.unshift(base.reason);
    return ruleOneA ? { kind: 'level', level: 'A', reasons, facts, unknownSeverityFiles, unknown } : { ...base, reasons, facts, unknownSeverityFiles, unknown };
  };

  if (input.scope === undefined) return done({ kind: 'unknown', reason: 'task.md names no Files' });
  const source = input.source;
  if (source.kind === 'unknown') return done({ kind: 'unknown', reason: `the file list is unknown (${source.reason})` });
  if (source.kind === 'not-root') return done({ kind: 'unknown', reason: `${source.root} is not the root of its git repository (the root is ${source.repositoryRoot})` });

  const graph = buildGraph(source);
  const { paths, touched, newModules } = readScope(input.scope, graph, source.sourceFiles);
  facts.unshift(`Facts, read from the import statements of the source files and the files named. ${SCOPE}`);
  for (const r of paths) {
    if (r.none !== undefined) { facts.push(`${r.given}: ${r.none}`); continue; }
    const named = [...r.modules, ...r.newModules.map((m) => `${m} (new: no source file there yet)`)];
    facts.push(`${r.given}: names ${named.length === 1 ? 'the module' : `${named.length} modules:`} ${named.join(', ')}`);
  }

  // Severity per touched module, by its failure-modes file.
  const severityOf = new Map<string, SeverityRead | { kind: 'absent' }>();
  for (const file of sorted(new Set(touched.map(failureModesFileOf).filter((f): f is string => f !== undefined)))) {
    const read = input.failureModes.get(file);
    const covered = touched.filter((m) => failureModesFileOf(m) === file);
    if (read === undefined || read.kind === 'absent') { severityOf.set(file, { kind: 'absent' }); facts.push(`${file}: not found; dependency reach is used for ${list(covered)}`); continue; }
    const s: SeverityRead = read.kind === 'unreadable' ? { kind: 'unknown', reason: `could not be read (${read.reason})`, notes: [] } : readSeverity(read.text);
    severityOf.set(file, s);
    for (const n of s.notes) facts.push(`${file}: ${n}`);
    if (s.kind === 'exact') { facts.push(`${file}: severity ${s.level}, every failure mode read`); reasons.push({ source: 'failure modes', level: s.level, text: `failure modes (${s.level}): ${file} gives ${s.level} for ${list(covered)}` }); }
    if (s.kind === 'at-least') {
      facts.push(`${file}: severity at least ${s.level} (${s.why.join('; ')})`);
      reasons.push({ source: 'failure modes', level: s.level, text: `failure modes (at least ${s.level}): ${file} gives at least ${s.level} for ${list(covered)}` });
      unread.push({ text: `${file}: ${s.why.join('; ')}`, couldGive: 'A' }); unknownSeverityFiles.push(file);
    }
    if (s.kind === 'unknown') {
      facts.push(`${file}: severity unknown (${s.reason}); dependency reach is used for ${list(covered)}`);
      unread.push({ text: `${file}: severity unknown (${s.reason})`, couldGive: 'A' }); unknownSeverityFiles.push(file);
    }
  }
  const hasReadableSeverity = (m: string): boolean => { const f = failureModesFileOf(m); const s = f === undefined ? undefined : severityOf.get(f); return s !== undefined && (s.kind === 'exact' || s.kind === 'at-least'); };
  const R = touched.filter((m) => !hasReadableSeverity(m));

  // Rules 3 to 5.
  const usedBy = (m: string): readonly string[] => (newModules.has(m) ? [] : graph.usedBy.get(m) ?? []);
  if (touched.length >= 2) reasons.push({ source: 'rule 3', level: 'B', text: `levels.md rule 3 (B), ${RULE3}: the change touches ${touched.length} modules: ${touched.join(', ')}` });
  else {
    const withDependents = R.find((m) => usedBy(m).length > 0);
    if (withDependents !== undefined) reasons.push({ source: 'rule 3', level: 'B', text: `levels.md rule 3 (B), ${RULE3}: ${withDependents} is used by ${usedBy(withDependents).join(', ')}` });
    else if (R.length === 1) {
      const m = R[0]!;
      // One touched module: every touched file is in it (a directory naming one module holds no other module).
      const imp = firstImporter(source, new Set(paths.flatMap((r) => r.touchedFiles)));
      if (imp !== undefined) reasons.push({ source: 'rule 4', level: 'C', text: `levels.md rule 4 (C), a change inside one module with fan-in > 0: ${m} has no dependent module; ${imp.importer} imports ${imp.imported}` });
      else reasons.push({ source: 'rule 5', level: 'D', text: `levels.md rule 5 (D), a change with no dependents: ${m} is used by no other module and no source file imports a touched file` });
    }
  }
  if (touched.length === 0) facts.push('the scope names no module: the reach rules give nothing');

  // Lower bound: the graph may hide a dependent (it can give B), a severity not fully read (it can give A).
  const incomplete = incompleteItemCount(graph);
  if (incomplete > 0) unread.unshift({ text: `the graph is incomplete: ${incomplete} import(s) or file(s) could not be resolved (see asdlc depgraph, "Not followed" and "Not resolved")`, couldGive: 'B' });
  const level = highest(reasons.map((r) => r.level)) ?? 'D';
  if (level !== 'A' && unread.length > 0) {
    for (const u of unread) unknown.push(`${u.text}; it could give ${u.couldGive}`);
    return { kind: 'level', level, lowerBound: { couldGive: highest(unread.map((u) => u.couldGive))!, items: unread }, reasons, facts, unknownSeverityFiles, unknown };
  }
  return { kind: 'level', level, reasons, facts, unknownSeverityFiles, unknown };
}

/** The proposal as the opening line words it: `B`, `at least D`, `unknown`. */
export function proposalWord(p: Proposal): string {
  if (p.kind === 'unknown') return 'unknown';
  return p.lowerBound ? `at least ${p.level}` : p.level;
}

/** The reason that gave the proposal its level (the first of the highest): the gate's finding names it. */
export function firstReason(p: Proposal): Reason | undefined {
  if (p.kind !== 'level') return undefined;
  return p.reasons.find((r) => r.level === p.level);
}

// ---------------------------------------------------------------- LLR-039: the comparison

/** A decision record, as the gate already holds them. */
export interface DecisionText { readonly path: string; readonly text: string }

/** The levels a `Rules` value lowers `task` to: the rules `level <T> = <L>` among those separated by `;` or `,` (D-7). */
export function levelRulesOf(rules: string | undefined, task: string): Level[] {
  const esc = task.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const rule = new RegExp(`^level\\s+${esc}\\s*=\\s*([abcd])$`, 'i');
  return (rules ?? '').split(/[;,]/).map((r) => rule.exec(r.trim())?.[1]?.toUpperCase() as Level | undefined).filter((l): l is Level => l !== undefined);
}

export type Comparison =
  | { readonly kind: 'at-least' }
  | { readonly kind: 'lowered'; readonly decision: string; readonly rule: string }
  | { readonly kind: 'lower' }
  | { readonly kind: 'unknown'; readonly reason: string; readonly possible: readonly string[] };

/** LLR-039: the recorded level against the proposal, with the lowering decisions. */
export function compareLevel(p: Proposal, recorded: Level | undefined, decisions: readonly DecisionText[], task: string): Comparison {
  const possible = sorted(decisions.filter((d) => headerValue(readHeader(d.text), 'Rules') === undefined && textNamesId(d.text, task)).map((d) => d.path));
  if (p.kind === 'unknown') return { kind: 'unknown', reason: `the proposal is unknown: ${p.reason}`, possible: [] };
  if (recorded === undefined) return { kind: 'unknown', reason: 'the Level of status.md could not be read', possible: [] };
  if (rank(recorded) >= rank(p.level)) {
    if (p.lowerBound && rank(recorded) < rank(p.lowerBound.couldGive)) {
      return { kind: 'unknown', reason: `the recorded level ${recorded} is at least the proposal's ${p.level}, which is a lower bound; what could not be read could give ${p.lowerBound.couldGive}`, possible: [] };
    }
    return { kind: 'at-least' };
  }
  for (const d of [...decisions].sort((a, b) => byString(a.path, b.path))) {
    const lowered = levelRulesOf(headerValue(readHeader(d.text), 'Rules'), task).find((l) => rank(l) <= rank(recorded));
    if (lowered !== undefined) return { kind: 'lowered', decision: d.path, rule: `level ${task} = ${lowered}` };
  }
  if (possible.length > 0) return { kind: 'unknown', reason: `the recorded level is lower than the proposal, and ${possible.join(', ')} name${possible.length === 1 ? 's' : ''} ${task} with no readable Rules: whether a decision lowers it is unknown`, possible };
  return { kind: 'lower' };
}

export function comparisonText(c: Comparison): string {
  switch (c.kind) {
    case 'at-least': return 'the recorded level is at least the proposal';
    case 'lowered': return `lowered by ${c.decision} (${c.rule})`;
    case 'lower': return 'the recorded level is lower than the proposal, and no decision lowers it';
    case 'unknown': return `unknown: ${c.reason}`;
  }
}

// ---------------------------------------------------------------- the text

/** LLR-039: the plain text `asdlc level --task` prints. */
export function renderLevel(task: string, p: Proposal, recorded: Level | undefined, c: Comparison): string {
  const out = [`level — ${task}: proposal ${proposalWord(p)}; recorded ${recorded ?? 'unknown'}.`, '', 'Reasons'];
  if (p.reasons.length === 0) out.push(p.kind === 'unknown' ? `  none: ${p.reason}` : '  none: no rule gave a level, so the proposal is D');
  for (const r of p.reasons) out.push(`  ${r.text}`);
  out.push('', 'Facts read');
  for (const f of p.facts) out.push(`  ${f}`);
  out.push('', 'Not judged by the tool');
  for (const n of NOT_JUDGED) out.push(`  ${n}`);
  if (p.unknown.length > 0 || (c.kind === 'unknown' && c.possible.length > 0)) {
    out.push('', 'Unknown');
    for (const u of p.unknown) out.push(`  ${u}`);
    if (c.kind === 'unknown') for (const d of c.possible) out.push(`  ${d}: names ${task} and gives no readable Rules (→ bookkeeper)`);
  }
  out.push('', 'Recorded', `  ${comparisonText(c)}`);
  return `${out.join('\n')}\n`;
}
