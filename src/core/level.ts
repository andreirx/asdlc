/**
 * The level's policy, pure (LLR-036 … LLR-040, DDD-003). `tools/level` reads the scope's paths, the source facts,
 * `levels.md`, the failure-modes files and the decisions and hands them in as plain data (`LevelInput`); this module
 * decides which modules the scope names, what each rule of `levels.md` gives, the severities, the proposal and whether
 * it is a lower bound, the comparison with the recorded level and the lowering decisions, and renders the text. It reads
 * no file and calls no process. `asdlc level` and the gate's `level` check both call it: one computation, two callers
 * (LLR-040).
 *
 * One rule closes the class of a level too low in silence (LLR-038; R-T-024-1 change 2): what the tool could not read
 * is never taken as "nothing there". It makes the proposal "at least" (naming the item and the highest level it could
 * give), or the comparison unknown (naming the input), or the proposal unknown; a verdict that readable facts already
 * settle stands.
 *
 * @module core
 * @maturity PROTOTYPE
 */

import { buildGraph, byString, foldPath, graphModuleOf, hasSourceExtension, isRelativeSpecifier, isTestFile, resolveRelative, SCOPE, type DepGraph, type SourceFacts, type UnresolvedImport } from './depgraph.js';
import { failureModesFileOf } from './impact.js';
import { headerValue, linesOutsideFences, readHeader, textNamesId } from './record.js';
import { LEVELS, type Level } from './task.js';

// ---------------------------------------------------------------- input

/**
 * A path of the task's `Files`. `isExistingDirectory`: a `stat` under the root found a directory. `kindUnknown`: the
 * `stat` failed for another reason than absence (the reason); the graph may still settle the kind (R-T-024-1 change 2).
 */
export interface ScopePath {
  readonly given: string;
  readonly isExistingDirectory: boolean;
  readonly kindUnknown?: string;
}

/** What a read of a human file found: the text, a confirmed absence, or why it could not be read. */
export type FileRead = { readonly kind: 'text'; readonly text: string } | { readonly kind: 'absent' } | { readonly kind: 'unreadable'; readonly reason: string };

/** A decision record that was read. */
export interface DecisionText { readonly path: string; readonly text: string }

/** The decisions under `process/input/decisions/`, with what could not be read (R-T-024-1 change 2). */
export interface DecisionsRead {
  readonly texts: readonly DecisionText[];
  readonly unreadable: readonly { readonly path: string; readonly reason: string }[];
  /** The folder could not be listed (not absent): the reason. */
  readonly unlisted?: string;
}

/** Everything the proposal and the comparison need, as facts `tools/level` gathered (D-2: a failed read is a fact here). */
export interface LevelInput {
  /**
   * The paths of `task.md`'s `Files`, or why there are none to judge (absent, no `Files`, or `task.md` unreadable).
   * `record`: the `task.md` whose `Files` key could not be read, when it exists (R-T-024-2 change 2: the gate lists it).
   */
  readonly scope: readonly ScopePath[] | { readonly unknown: string; readonly record?: string };
  readonly source: SourceFacts;
  /** `process/input/levels.md`. */
  readonly levelsFile: FileRead;
  /** The failure-modes file of each touched module (`failureModesFilesToRead`), by repository path. */
  readonly failureModes: ReadonlyMap<string, FileRead>;
  readonly decisions: DecisionsRead;
}

export const NO_FILES = 'task.md names no Files';
const LEVELS_FILE = 'process/input/levels.md';
const rank = (l: Level): number => LEVELS.indexOf(l);
const highest = (ls: readonly Level[]): Level | undefined => ls.reduce<Level | undefined>((a, b) => (a === undefined || rank(b) > rank(a) ? b : a), undefined);
const sorted = (xs: Iterable<string>): string[] => [...xs].sort(byString);
const list = (xs: readonly string[]): string => (xs.length === 0 ? 'none' : xs.join(', '));
const dirOf = (path: string): string => graphModuleOf(path);
const scopePaths = (s: LevelInput['scope']): readonly ScopePath[] => ('unknown' in s ? [] : s);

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
  /** The path's kind could not be read and the graph does not settle it: it may name any module (R-T-024-1 change 2). */
  readonly unclassified?: string;
  /** A note on how the kind was settled from the graph. */
  readonly note?: string;
}

const ENDS_AS_DIRECTORY = /(^|\/)\.{0,2}$/;
export const NAMES_NO_MODULE_NOW = 'names no module now; a source file written under it is judged when the tool runs again';

/**
 * LLR-036: the modules and source files a path of `Files` names. A directory (ending in `/`, `.` or `..`, or an existing
 * directory) names the graph modules at or below it; a source file that is not a test file names the module of its
 * directory, new or not; anything else names no module, with the reason. An absolute path, or one that leaves the
 * root, names nothing (`foldPath` does not reject a leading `/`, so this function does: B-T-024-1, D-3). When the
 * path's kind could not be read, the graph settles it where it can (a source file, or a folder that holds source
 * files); otherwise the path is unclassified.
 */
export function scopePathNames(path: ScopePath, modules: readonly string[], sourceFiles: readonly string[]): PathReading {
  const given = path.given;
  const empty = { given, modules: [], newModules: [], touchedFiles: [] };
  if (given.startsWith('/')) return { ...empty, none: 'an absolute path; it names nothing in the repository' };
  const p = foldPath(given);
  if (p === undefined) return { ...empty, none: 'it leaves the repository' };
  let isDirectory = ENDS_AS_DIRECTORY.test(given) || path.isExistingDirectory || p === '.';
  let note: string | undefined;
  if (!isDirectory && path.kindUnknown !== undefined) {
    if (sourceFiles.includes(p)) note = `its kind could not be read (${path.kindUnknown}); the graph lists it as a source file`;
    else if (modules.includes(p) || sourceFiles.some((f) => f.startsWith(`${p}/`))) { isDirectory = true; note = `its kind could not be read (${path.kindUnknown}); the graph lists source files under it`; }
    else return { ...empty, unclassified: `its kind could not be read (${path.kindUnknown}) and the graph does not settle it` };
  }
  const withNote = <T extends object>(r: T): T => (note === undefined ? r : { ...r, note });
  if (isDirectory) {
    const named = modules.filter((x) => p === '.' || x === p || x.startsWith(`${p}/`));
    const files = sourceFiles.filter((f) => p === '.' || f.startsWith(`${p}/`));
    return named.length === 0 ? withNote({ ...empty, none: NAMES_NO_MODULE_NOW }) : withNote({ given, modules: named, newModules: [], touchedFiles: sorted(files) });
  }
  if (!hasSourceExtension(p)) return withNote({ ...empty, none: 'not a source file' });
  if (isTestFile(p)) return withNote({ ...empty, none: 'a test file' });
  const m = dirOf(p);
  return withNote(modules.includes(m) ? { given, modules: [m], newModules: [], touchedFiles: [p] } : { given, modules: [], newModules: [m], touchedFiles: [p] });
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
export function failureModesFilesToRead(scope: LevelInput['scope'], source: SourceFacts): string[] {
  if ('unknown' in scope || source.kind !== 'read') return [];
  const { touched } = readScope(scope, buildGraph(source), source.sourceFiles);
  return sorted(new Set(touched.map(failureModesFileOf).filter((f): f is string => f !== undefined)));
}

// ---------------------------------------------------------------- LLR-037: severity

/** One failure-mode section as read: its heading, its readable severities with their lines, its unreadable lines. */
export interface SectionRead {
  readonly heading: string;
  readonly line: number;
  readonly severities: readonly { readonly level: Level; readonly line: number }[];
  readonly unreadable: readonly number[];
}

/** The severity a failure-modes file gives (LLR-037 and its corrections), with the sections it rests on. */
export type SeverityRead =
  | { readonly kind: 'exact'; readonly level: Level; readonly notes: readonly string[]; readonly sections: readonly SectionRead[] }
  | { readonly kind: 'at-least'; readonly level: Level; readonly why: readonly string[]; readonly notes: readonly string[]; readonly sections: readonly SectionRead[] }
  | { readonly kind: 'unknown'; readonly reason: string; readonly notes: readonly string[]; readonly sections: readonly SectionRead[] };

const HEADING = /^#{2,6}[ \t]/;
const SEVERITY_LINE = /^[ \t]*(?:(?:[-*+]|\d+\.)[ \t]+)?(?:\*\*|_)?severity(?:\*\*|_)?[ \t]*:(.*)$/i;
const SEVERITY_VALUE = /^([abcd])(?:$|[ .,;(—])/i;

/** A severity line's value, read (`B`), or `undefined` when the line is a severity line that cannot be read. */
function severityValue(raw: string): Level | undefined {
  const v = raw.replace(/^[\s*_]+|[\s*_]+$/g, '');
  const m = SEVERITY_VALUE.exec(v);
  return m ? (m[1]!.toUpperCase() as Level) : undefined;
}

/** A section as the output names it: `"## Stale" (line 3)`. */
export const sectionName = (s: { heading: string; line: number }): string => `"${s.heading}" (line ${s.line})`;

/**
 * LLR-037: the severity of a failure-modes file's text. Exact only when every failure-mode section (a `##`…`######`
 * heading) holds a readable `Severity` line and none holds an unreadable one; otherwise "at least" the worst read, each
 * section that lacks one named; unknown when nothing readable is there. Fenced code is left out; LF and CRLF read alike.
 */
export function readSeverity(text: string): SeverityRead {
  const lines = linesOutsideFences(text);
  const sections: { heading: string; line: number; severities: { level: Level; line: number }[]; unreadable: number[] }[] = [];
  const outsideReadable: Level[] = [];
  const outsideUnreadable: number[] = [];
  const outsideLines: number[] = [];
  for (const { line, text: t } of lines) {
    if (HEADING.test(t)) { sections.push({ heading: t.trim(), line, severities: [], unreadable: [] }); continue; }
    const m = SEVERITY_LINE.exec(t);
    if (!m) continue;
    const v = severityValue(m[1]!);
    const at = sections[sections.length - 1];
    if (at === undefined) { outsideLines.push(line); if (v !== undefined) outsideReadable.push(v); else outsideUnreadable.push(line); continue; }
    if (v !== undefined) at.severities.push({ level: v, line }); else at.unreadable.push(line);
  }
  if (sections.length === 0) {
    const worst = highest(outsideReadable);
    const unread = outsideUnreadable.map((n) => `line ${n}: a Severity line that cannot be read`);
    if (worst === undefined) return { kind: 'unknown', reason: unread.length > 0 ? `no failure-mode heading, and no readable Severity line (${unread.join('; ')})` : 'no failure-mode heading and no Severity line', notes: [], sections };
    return { kind: 'at-least', level: worst, why: ['the file has no failure-mode heading (DEC-020)', ...unread], notes: [], sections };
  }
  const notes = [
    ...outsideLines.map((n) => `line ${n}: a Severity line outside any failure mode, not counted`),
    ...sections.filter((s) => s.severities.length > 1).map((s) => `${sectionName(s)}: more than one Severity line; the worst counts`),
  ];
  const worst = highest(sections.flatMap((s) => s.severities.map((x) => x.level)));
  const why = sections.flatMap((s) => {
    if (s.severities.length === 0 && s.unreadable.length === 0) return [`${sectionName(s)}: no Severity line`];
    return s.unreadable.map((n) => `${sectionName(s)}: line ${n}, a Severity line that cannot be read`);
  });
  if (worst === undefined) return { kind: 'unknown', reason: `no readable Severity line in any failure mode (${why.join('; ')})`, notes, sections };
  return why.length === 0 ? { kind: 'exact', level: worst, notes, sections } : { kind: 'at-least', level: worst, why, notes, sections };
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

/**
 * Whether a scope path can match any `irreversible:` item at all: a path inside the repository (not absolute, folding
 * does not leave the root). `overlap` and the unread-`levels.md` case use this one rule (R-T-024-2 change 3).
 */
export function mayMatchAnItem(scopePath: string): boolean {
  return !scopePath.startsWith('/') && foldPath(scopePath) !== undefined;
}

/** How a scope path and an `irreversible:` item overlap (LLR-038, round 4), or `undefined` when they do not. */
export function overlap(scopePath: string, item: string): 'equal' | 'under' | 'contains' | undefined {
  if (!mayMatchAnItem(scopePath) || !mayMatchAnItem(item)) return undefined;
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

const unresolvedText = (u: UnresolvedImport): string => (u.specifier === null ? `${u.file}:${u.line}: the specifier is not a single string literal` : `${u.file}:${u.line}: '${u.specifier}' resolves to no source file`);

/** Each item that makes the graph incomplete (LLR-034, correction), with its file and line (R-T-024-1 change 4). */
function graphGaps(graph: DepGraph): string[] {
  return [
    ...graph.unresolved.map(unresolvedText),
    ...graph.unreadable.map((u) => `${u.path}: could not be read (${u.reason})`),
    ...graph.syntaxErrors.map((f) => `${f}: read with syntax errors; its imports may be incomplete`),
  ];
}

/** The facts lines of one failure-modes file's sections: each heading with its line and each Severity line read. */
function sectionFacts(file: string, s: SeverityRead): string[] {
  return s.sections.map((x) => {
    const read = x.severities.map((v) => `Severity ${v.level} (line ${v.line})`);
    const bad = x.unreadable.map((n) => `an unreadable Severity line (line ${n})`);
    return `${file}: ${sectionName(x)}: ${[...read, ...bad].join(', ') || 'no Severity line'}`;
  });
}

/** LLR-038: the proposed level of the change `input.scope` names, with its reasons. */
export function proposeLevel(input: LevelInput): Proposal {
  const reasons: Reason[] = [];
  const facts: string[] = [];
  const unknown: string[] = [];
  const unread: UnreadItem[] = [];
  const unknownSeverityFiles: string[] = [];
  const paths0 = scopePaths(input.scope);

  // Rule 1: paths, judged whatever the graph says. An unreadable levels.md proves no absence of a match: for a scope
  // that has a path, it is an unread item that could give A (R-T-024-1, the decision taken in task.md).
  if (input.levelsFile.kind === 'absent') facts.push(`${LEVELS_FILE}: not found; levels.md rule 1 gives nothing`);
  else if (input.levelsFile.kind === 'unreadable') {
    facts.push(`${LEVELS_FILE}: could not be read (${input.levelsFile.reason})`);
    if (paths0.some((p) => mayMatchAnItem(p.given))) unread.push({ text: `${LEVELS_FILE} could not be read (${input.levelsFile.reason}): an irreversible: item may match the scope`, couldGive: 'A' });
  } else {
    const irr = irreversibleItems(input.levelsFile.text);
    if (!irr.found) facts.push(`${LEVELS_FILE}: no irreversible: line; levels.md rule 1 gives nothing`);
    else facts.push(`${LEVELS_FILE} irreversible: ${list(irr.items)}`);
    for (const p of irr.placeholders) facts.push(`${LEVELS_FILE} irreversible: ${p}: not read as a path (placeholder)`);
    for (const path of paths0) {
      for (const item of irr.items) {
        const o = overlap(path.given, item);
        if (o === undefined) continue;
        const how = o === 'equal' ? 'the scope is the item' : o === 'under' ? 'the scope is under the item' : 'the scope contains the item';
        reasons.push({ source: 'rule 1', level: 'A', text: `levels.md rule 1 (A): ${path.given} and the irreversible: item ${item}: ${how}` });
      }
    }
  }
  const ruleOneA = reasons.some((r) => r.source === 'rule 1');
  const done = (reason: string): Proposal => {
    unknown.unshift(reason);
    for (const u of unread) unknown.push(`${u.text}; it could give ${u.couldGive}`);
    return ruleOneA ? { kind: 'level', level: 'A', reasons, facts, unknownSeverityFiles, unknown } : { kind: 'unknown', reason, reasons, facts, unknownSeverityFiles, unknown };
  };

  if ('unknown' in input.scope) return done(input.scope.unknown);
  const source = input.source;
  if (source.kind === 'unknown') return done(`the file list is unknown (${source.reason})`);
  if (source.kind === 'not-root') return done(`${source.root} is not the root of its git repository (the root is ${source.repositoryRoot})`);

  const graph = buildGraph(source);
  const { paths, touched, newModules } = readScope(input.scope, graph, source.sourceFiles);
  facts.unshift(`Facts, read from the import statements of the source files and the files named. ${SCOPE}`);
  for (const r of paths) {
    const note = r.note === undefined ? '' : ` (${r.note})`;
    if (r.unclassified !== undefined) {
      facts.push(`${r.given}: ${r.unclassified}`);
      unread.push({ text: `${r.given}: ${r.unclassified}; it may name any module`, couldGive: 'A' });
      continue;
    }
    if (r.none !== undefined) { facts.push(`${r.given}: ${r.none}${note}`); continue; }
    const named = [...r.modules, ...r.newModules.map((m) => `${m} (new: no source file there yet)`)];
    facts.push(`${r.given}: names ${named.length === 1 ? 'the module' : `${named.length} modules:`} ${named.join(', ')}${note}`);
  }

  // Severity per touched module, by its failure-modes file; the sections and lines it rests on are facts (change 4).
  const severityOf = new Map<string, SeverityRead | { kind: 'absent' }>();
  for (const file of sorted(new Set(touched.map(failureModesFileOf).filter((f): f is string => f !== undefined)))) {
    const read = input.failureModes.get(file);
    const covered = touched.filter((m) => failureModesFileOf(m) === file);
    if (read === undefined || read.kind === 'absent') { severityOf.set(file, { kind: 'absent' }); facts.push(`${file}: not found; dependency reach is used for ${list(covered)}`); continue; }
    const s: SeverityRead = read.kind === 'unreadable' ? { kind: 'unknown', reason: `could not be read (${read.reason})`, notes: [], sections: [] } : readSeverity(read.text);
    severityOf.set(file, s);
    facts.push(...sectionFacts(file, s));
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
  if (touched.length === 0 && !paths.some((r) => r.unclassified !== undefined)) facts.push('the scope names no module: the reach rules give nothing');

  // Lower bound: each item that may hide a dependent can give B; a severity not fully read, an unread levels.md or an
  // unclassified path can give A. Every item is named with its file and line (change 4).
  const gaps = graphGaps(graph);
  for (const g of gaps) facts.push(`graph incomplete: ${g}`);
  unread.unshift(...gaps.map((g) => ({ text: `the graph is incomplete: ${g}`, couldGive: 'B' as Level })));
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

/**
 * The rules of a `Rules` value (separated by `;` or `,`) that concern `task`'s level (D-7). The grammar that grants a
 * lowering is exact: `level <T> = <L>` gives L. Identifying a rule that may be about the task's level is looser
 * (R-T-024-2 change 1): a rule that holds the word `level` and the task id as a whole token (not followed or preceded by
 * a word character or `-`; `T-9:` and `T-9=` name T-9, `T-90` does not) and is not the exact grant is unreadable
 * (`level T-9 = Z`, `level T-9: C`).
 */
export function levelRulesOf(rules: string | undefined, task: string): { readonly levels: readonly Level[]; readonly unreadable: readonly string[] } {
  const esc = task.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const exact = new RegExp(`^level\\s+${esc}\\s*=\\s*([abcd])$`, 'i');
  const aboutLevel = new RegExp(`\\blevel\\b[\\s\\S]*(?<![\\w-])${esc}(?![\\w-])|(?<![\\w-])${esc}(?![\\w-])[\\s\\S]*\\blevel\\b`, 'i');
  const levels: Level[] = [];
  const unreadable: string[] = [];
  for (const r of (rules ?? '').split(/[;,]/).map((x) => x.trim())) {
    const m = exact.exec(r);
    if (m) { levels.push(m[1]!.toUpperCase() as Level); continue; }
    if (aboutLevel.test(r)) unreadable.push(r);
  }
  return { levels, unreadable };
}

/** A `Rules` value a tool cannot read: absent, or the word `unknown` (what a tool writes for a key it could not read). */
const unreadRules = (v: string | undefined): boolean => v === undefined || v.trim().toLowerCase() === 'unknown';

/** A decision that may lower the task's level and could not be read as doing so or not: the file and why. */
export interface PossibleDecision { readonly path: string; readonly why: string }

/** Every possible lowering decision (R-T-024-1 changes 2 and 3), listed whatever the verdict. */
export function possibleDecisions(d: DecisionsRead, task: string): PossibleDecision[] {
  const out: PossibleDecision[] = [];
  for (const x of d.texts) {
    const rules = headerValue(readHeader(x.text), 'Rules');
    if (unreadRules(rules)) { if (textNamesId(x.text, task)) out.push({ path: x.path, why: `names ${task} and gives no readable Rules` }); continue; }
    for (const r of levelRulesOf(rules, task).unreadable) out.push({ path: x.path, why: `its rule "${r}" names ${task}'s level and gives no readable level` });
  }
  for (const u of d.unreadable) out.push({ path: u.path, why: `could not be read (${u.reason})` });
  if (d.unlisted !== undefined) out.push({ path: 'process/input/decisions', why: `could not be listed (${d.unlisted})` });
  return out.sort((a, b) => byString(a.path, b.path) || byString(a.why, b.why));
}

export type Comparison = (
  | { readonly kind: 'at-least' }
  | { readonly kind: 'lowered'; readonly decision: string; readonly rule: string }
  | { readonly kind: 'lower' }
  | { readonly kind: 'unknown'; readonly reason: string }
) & { readonly possible: readonly PossibleDecision[] };

/**
 * LLR-039: the recorded level against the proposal, with the lowering decisions. `recordedUnknown`: why the recorded
 * level could not be read, when `status.md` itself could not be (the `Level` line unreadable otherwise).
 */
export function compareLevel(p: Proposal, recorded: Level | undefined, decisions: DecisionsRead, task: string, recordedUnknown?: string): Comparison {
  const possible = possibleDecisions(decisions, task);
  if (p.kind === 'unknown') return { kind: 'unknown', reason: `the proposal is unknown: ${p.reason}`, possible };
  if (recorded === undefined) return { kind: 'unknown', reason: recordedUnknown ?? 'the Level of status.md could not be read', possible };
  if (rank(recorded) >= rank(p.level)) {
    if (p.lowerBound && rank(recorded) < rank(p.lowerBound.couldGive)) {
      const items = p.lowerBound.items.filter((u) => rank(u.couldGive) > rank(recorded)).map((u) => u.text);
      return { kind: 'unknown', reason: `the recorded level ${recorded} is at least the proposal's ${p.level}, which is a lower bound; what could not be read could give ${p.lowerBound.couldGive}: ${items.join('; ')}`, possible };
    }
    return { kind: 'at-least', possible };
  }
  for (const d of [...decisions.texts].sort((a, b) => byString(a.path, b.path))) {
    const lowered = levelRulesOf(headerValue(readHeader(d.text), 'Rules'), task).levels.find((l) => rank(l) <= rank(recorded));
    if (lowered !== undefined) return { kind: 'lowered', decision: d.path, rule: `level ${task} = ${lowered}`, possible };
  }
  if (possible.length > 0) {
    return { kind: 'unknown', reason: `the recorded level is lower than the proposal, and whether a decision lowers it is unknown: ${possible.map((x) => `${x.path} ${x.why}`).join('; ')}`, possible };
  }
  return { kind: 'lower', possible };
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

/** LLR-039: the plain text `asdlc level --task` prints. `notes` are facts the command read itself (an unreadable status.md). */
export function renderLevel(task: string, p: Proposal, recorded: Level | undefined, c: Comparison, notes: readonly string[] = []): string {
  const out = [`level — ${task}: proposal ${proposalWord(p)}; recorded ${recorded ?? 'unknown'}.`, '', 'Reasons'];
  if (p.reasons.length === 0) out.push(p.kind === 'unknown' ? `  none: ${p.reason}` : '  none: no rule gave a level, so the proposal is D');
  for (const r of p.reasons) out.push(`  ${r.text}`);
  out.push('', 'Facts read');
  for (const f of [...notes, ...p.facts]) out.push(`  ${f}`);
  out.push('', 'Not judged by the tool');
  for (const n of NOT_JUDGED) out.push(`  ${n}`);
  if (p.unknown.length > 0 || c.possible.length > 0) {
    out.push('', 'Unknown');
    for (const u of p.unknown) out.push(`  ${u}`);
    for (const d of c.possible) out.push(`  ${d.path}: ${d.why} (→ bookkeeper)`);
  }
  out.push('', 'Recorded', `  ${comparisonText(c)}`);
  return `${out.join('\n')}\n`;
}
