/**
 * The impact set's policy, pure (LLR-041 … LLR-043; DDD-002 D-1). `tools/impact` reads git, the files and the lexmap
 * index and hands the facts in; this module decides the kind of each changed file, the touched modules, the items in
 * their order and with their ids, and renders the file `process/verification/trace/<T>-impact.md`. It also holds the
 * file's reader (`readImpactFile`), so that the gate and `orient` read the file with the rule it is written with.
 *
 * One rule closes the class of LLR-042 (correction): nothing the analysis could not read or resolve is dropped in
 * silence; it is listed with its reason, and a definite item is never withheld because of it.
 *
 * @module core
 * @maturity PROTOTYPE
 */

import { buildGraph, byString, graphModuleOf, hasSourceExtension, incompleteItemCount, isRelativeSpecifier, isTestFile, reachOf, resolveRelative, SCOPE, type DepGraph, type ImportFact, type SourceFacts } from './depgraph.js';
import { INPUT_DIR, LOCAL_DIR, OUTPUT_DIR, VERIFICATION_DIR } from './layout.js';
import { headerValue, readHeader, textNamesId } from './record.js';

/** Where the impact set of a task is written; the `impact` selector of `packs.md` reads it. */
export const impactFileOf = (task: string): string => `${VERIFICATION_DIR}/trace/${task}-impact.md`;

/** The folders the change leaves out: the ones the candidate never covers (PROCESS.md §2; LLR-041). */
export const IMPACT_EXCLUDED_DIRS: readonly string[] = [OUTPUT_DIR, VERIFICATION_DIR, LOCAL_DIR];

export const inExcludedDir = (path: string): boolean => IMPACT_EXCLUDED_DIRS.some((d) => path === d || path.startsWith(`${d}/`));

/**
 * The failure-modes file of a graph module (LLR-037 "Which file"; LLR-042 kind 4): `process/input/failure-modes/<first
 * segment>.md`; none for the root module `.`. `orient`'s `moduleOf` follows the same first-segment convention for scope
 * paths (and gives a root file a module of its own); this function takes graph-module paths only (DDD-002 D-7).
 */
export function failureModesFileOf(module: string): string | undefined {
  if (module === '.') return undefined;
  return `${INPUT_DIR}/failure-modes/${module.split('/')[0]}.md`;
}

/**
 * A changed file (LLR-041). `exists`: the file is in the working tree now (false: deleted since the baseline).
 * `existsUnknown`: whether it exists could not be checked (the reason); it is taken as present and listed as not read.
 */
export interface ChangedFile { readonly path: string; readonly exists: boolean; readonly existsUnknown?: string }

/** A finding file as `tools/impact` found it: its text, or why it could not be read (never taken as absent). */
export type FindingInput = { readonly path: string; readonly text: string } | { readonly path: string; readonly unreadable: string };
export type ChangedKind = 'source' | 'test' | 'other';

/** LLR-041: a source file (a source extension, not a test file), a test file, or any other file. */
export function changedKind(path: string): ChangedKind {
  if (!hasSourceExtension(path)) return 'other';
  return isTestFile(path) ? 'test' : 'source';
}

/** LLR-041: the modules the changed source files touch, in path order. */
export function touchedModules(files: readonly ChangedFile[]): string[] {
  return [...new Set(files.filter((f) => changedKind(f.path) === 'source').map((f) => graphModuleOf(f.path)))].sort(byString);
}

/** The test files' facts (`readTestFacts`, `tools/depgraph`): imports, the texts read, what could not be read. */
export interface TestFactsInput {
  readonly imports: ReadonlyMap<string, readonly ImportFact[]>;
  readonly texts: ReadonlyMap<string, string>;
  readonly unreadable: readonly { readonly path: string; readonly reason: string }[];
  readonly syntaxErrors: readonly string[];
}

/** What a failure-modes file is for the impact set: absent (a fact line), present (an item), or present and unreadable (an item with the reason). */
export type FailureModesState = { readonly kind: 'absent' } | { readonly kind: 'present' } | { readonly kind: 'unreadable'; readonly reason: string };

/** The lexmap hints: the rendered section, or why the index could not be built (LLR-043). */
export type HintsInput = { readonly kind: 'section'; readonly text: string } | { readonly kind: 'unavailable'; readonly reason: string };

export interface ImpactInput {
  readonly task: string;
  /** The task's current candidate (LLR-018); `undefined` when it is unknown (`candidateUnknownReason` says why). */
  readonly candidate: string | undefined;
  readonly candidateUnknownReason?: string;
  /** How the baseline is named in the file: `the start commit <id>` or `HEAD (…)`. */
  readonly baseline: string;
  /** Lines the file states after its opening line: the blank-start-commit words, the moved-tree line. */
  readonly notices: readonly string[];
  /** The change (LLR-041), or why it is unknown. */
  readonly change: { readonly kind: 'known'; readonly files: readonly ChangedFile[] } | { readonly kind: 'unknown'; readonly reason: string };
  readonly source: SourceFacts;
  readonly tests: TestFactsInput;
  readonly findings: readonly FindingInput[];
  /** Why `process/output/findings/` could not be listed; `undefined` when it was listed or is absent. */
  readonly findingsUnlisted?: string;
  /** Keyed by the file `failureModesFileOf` names; a file not in the map is taken as absent. */
  readonly failureModes: ReadonlyMap<string, FailureModesState>;
  readonly hints: HintsInput;
}

export type ItemKind = 'touched module' | 'dependent module' | 'test' | 'failure modes' | 'finding' | 'hints';
export interface ImpactItem {
  readonly id: string;
  readonly kind: ItemKind;
  /** The item's line after its id. */
  readonly line: string;
  /** Further lines, indented under the item. */
  readonly more: readonly string[];
}

export interface Impact {
  /** `undefined`: the impact set is unknown. */
  readonly items: readonly ImpactItem[] | undefined;
  readonly text: string;
}

const list = (xs: readonly string[]): string => (xs.length === 0 ? 'none' : xs.join(', '));
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** LLR-034's words for a graph that cannot be had (the file list is unknown, the root is not the repository's). */
function unknownGraphReason(facts: SourceFacts): string | undefined {
  if (facts.kind === 'unknown') return `the file list is unknown (${facts.reason})`;
  if (facts.kind === 'not-root') return `${facts.root} is not the root of its git repository (the root is ${facts.repositoryRoot}); the graph is given for a repository root only`;
  return undefined;
}

/** The requirement ids a test file's text names, as the trace rule reads them (`LLR-###` as a whole word), distinct, in id order. */
export function requirementIdsOf(text: string): string[] {
  const ids = new Set<string>();
  for (const m of text.matchAll(/\bLLR-(\d+)\b/g)) ids.add(`LLR-${m[1]}`);
  return [...ids].sort((a, b) => Number(a.slice(4)) - Number(b.slice(4)) || byString(a, b));
}

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A text names a path as a whole path: not as the start or the end of a longer path (LLR-042 kind 5). */
export function textNamesPath(text: string, path: string): boolean {
  return new RegExp(`(^|[^A-Za-z0-9_./-])${escapeRe(path)}(?=$|[^A-Za-z0-9_/.-]|\\.(?![A-Za-z0-9_/-]))`, 'm').test(text);
}

function titleOf(text: string): string {
  const heading = text.split('\n').find((l) => /^#\s+/.test(l));
  return heading !== undefined ? heading.replace(/^#\s+/, '').trim() : '(no title line)';
}

const findingNumber = (path: string): number => Number(/F-(\d+)/.exec(path)?.[1] ?? Number.MAX_SAFE_INTEGER);

interface Draft { readonly kind: ItemKind; readonly line: string; readonly more: readonly string[]; readonly testUnknown?: boolean }

/** LLR-042 kind 3: the walk from the test files to the changed source files, over resolved relative imports. */
function testDrafts(input: ImpactInput, graphFacts: Extract<SourceFacts, { kind: 'read' }>, changed: readonly ChangedFile[]): Draft[] {
  const changedSources = changed.filter((f) => changedKind(f.path) === 'source');
  const deleted = new Set(changedSources.filter((f) => !f.exists).map((f) => f.path));
  const resolutionSet = new Set<string>([...graphFacts.sourceFiles, ...deleted]);
  const changedSet = new Set(changedSources.map((f) => f.path));
  // Reverse file edges between source files.
  const importers = new Map<string, Set<string>>();
  for (const [file, facts] of graphFacts.imports) {
    for (const fact of facts) {
      if (fact.specifier === null || !isRelativeSpecifier(fact.specifier)) continue;
      const target = resolveRelative(file, fact.specifier, resolutionSet);
      if (target === undefined || target === file) continue;
      const s = importers.get(target); if (s) s.add(file); else importers.set(target, new Set([file]));
    }
  }
  // Breadth-first from the changed files: for each source file, the changed file it reaches first and how far.
  const reached = new Map<string, { target: string; distance: number }>();
  let frontier = [...changedSet].sort(byString);
  for (const c of frontier) reached.set(c, { target: c, distance: 0 });
  while (frontier.length > 0) {
    const next: string[] = [];
    for (const node of frontier) {
      for (const p of [...(importers.get(node) ?? [])].sort(byString)) {
        if (reached.has(p)) continue;
        reached.set(p, { target: reached.get(node)!.target, distance: reached.get(node)!.distance + 1 });
        next.push(p);
      }
    }
    frontier = next.sort(byString);
  }
  const shown = (p: string): string => (deleted.has(p) ? `${p} (deleted)` : p);
  const unreadable = new Map(input.tests.unreadable.map((u) => [u.path, u.reason]));
  const syntax = new Set(input.tests.syntaxErrors);
  const changedTests = new Map(changed.filter((f) => changedKind(f.path) === 'test').map((f) => [f.path, f]));
  const paths = [...new Set([...graphFacts.testFiles, ...changedTests.keys()])].sort(byString);
  const drafts: Draft[] = [];
  for (const t of paths) {
    const changedTest = changedTests.get(t);
    const text = input.tests.texts.get(t);
    const facts = input.tests.imports.get(t) ?? [];
    const notes: string[] = [];
    if (unreadable.has(t)) notes.push(`could not be read (${unreadable.get(t)})`);
    else if (text === undefined && changedTest !== undefined && !changedTest.exists) notes.push('deleted');
    if (syntax.has(t)) notes.push('read with syntax errors; its imports may be incomplete');
    let link: string | undefined;
    let best: { file: string; target: string; distance: number } | undefined;
    for (const fact of facts) {
      if (fact.specifier === null) { notes.push(`non-literal import at line ${fact.line}`); continue; }
      if (!isRelativeSpecifier(fact.specifier)) continue;
      const target = resolveRelative(t, fact.specifier, resolutionSet);
      if (target === undefined) { notes.push(`${fact.specifier} at line ${fact.line} resolves to no source file`); continue; }
      const r = reached.get(target);
      if (r === undefined) continue;
      if (best === undefined || r.distance < best.distance || (r.distance === best.distance && byString(target, best.file) < 0)) best = { file: target, target: r.target, distance: r.distance };
    }
    if (changedTest !== undefined) link = changedTest.exists ? 'changed' : 'changed (deleted)';
    else if (best !== undefined) link = best.distance === 0 ? `imports ${shown(best.file)}` : `imports ${shown(best.file)}, which reaches ${shown(best.target)}`;
    const unknownLink = notes.some((n) => n !== 'deleted');
    if (link === undefined && !unknownLink) continue;
    const reqs = text !== undefined ? `requirements: ${list(requirementIdsOf(text))}` : 'requirements: not read';
    const line = link !== undefined
      ? `test ${t}: ${link}; ${reqs}`
      : `test ${t}: its link to the change is unknown: ${notes.join('; ')}; ${reqs}`;
    const more = link !== undefined && unknownLink ? [`also: ${notes.filter((n) => n !== 'deleted').join('; ')}`] : [];
    drafts.push({ kind: 'test', line, more, testUnknown: unknownLink });
  }
  return drafts;
}

/** The graph's limits (LLR-042, correction): every item of the whole repository that can hide an edge, one line each. */
function limitLines(graph: DepGraph): string[] {
  const out: string[] = [];
  for (const u of graph.unresolved) out.push(u.specifier === null ? `- ${u.file}:${u.line}: the specifier is not a single string literal` : `- ${u.file}:${u.line}: '${u.specifier}' resolves to no source file`);
  for (const u of graph.unreadable) out.push(`- ${u.path}: could not be read (${u.reason})`);
  for (const f of graph.syntaxErrors) out.push(`- ${f}: read with syntax errors; its imports may be incomplete`);
  return out;
}

/** LLR-041 … LLR-043: the items and the text of the impact file. */
export function computeImpact(input: ImpactInput): Impact {
  const head = (items: string): string[] => [`Candidate: ${input.candidate ?? 'unknown'}`, `Items: ${items}`, '', `# Impact set — ${input.task}`, ''];
  const opening = [
    `Written by \`asdlc impact\`; rewritten at each run. The change: ${input.baseline} → the working tree, without ${IMPACT_EXCLUDED_DIRS.map((d) => `${d}/`).join(', ')}. Name every item (I-1, I-2, …) in the review and say what you checked for it.`,
    ...input.notices,
    ...(input.candidate === undefined ? [`The current candidate is unknown${input.candidateUnknownReason ? `: ${input.candidateUnknownReason}` : ''}.`] : []),
  ];
  const graphUnknown = unknownGraphReason(input.source);
  const unknownReason = input.change.kind === 'unknown' ? input.change.reason : graphUnknown;
  if (unknownReason !== undefined || input.change.kind !== 'known' || input.source.kind !== 'read') {
    const text = [...head('unknown'), ...opening, '', '## Facts', '', `The impact set is unknown: ${unknownReason ?? 'no graph could be read'}. No item is given.`, ''].join('\n');
    return { items: undefined, text };
  }
  const files = [...input.change.files].sort((a, b) => byString(a.path, b.path));
  const graph = buildGraph(input.source);
  const touched = touchedModules(files);
  const touchedSet = new Set(touched);
  const drafts: Draft[] = [];

  // 1. touched modules
  for (const m of touched) {
    const changedHere = files.filter((f) => changedKind(f.path) === 'source' && graphModuleOf(f.path) === m).map((f) => (f.exists ? f.path : `${f.path} (deleted)`));
    if (!graph.modules.includes(m)) drafts.push({ kind: 'touched module', line: `touched module ${m}: not in the graph (new, or every source file deleted); changed: ${list(changedHere)}; no dependent`, more: [] });
    else drafts.push({ kind: 'touched module', line: `touched module ${m}: changed: ${list(changedHere)}; direct dependents: ${list(graph.usedBy.get(m) ?? [])}; reach: ${list(reachOf(graph, m))}`, more: [] });
  }
  // 2. dependent modules
  const inGraph = touched.filter((m) => graph.modules.includes(m));
  const dependents = [...new Set(inGraph.flatMap((m) => reachOf(graph, m)))].filter((d) => !touchedSet.has(d)).sort(byString);
  for (const d of dependents) {
    const direct = inGraph.filter((m) => (graph.usedBy.get(m) ?? []).includes(d));
    drafts.push(direct.length > 0
      ? { kind: 'dependent module', line: `dependent module ${d}: depends directly on ${list(direct)}`, more: [] }
      : { kind: 'dependent module', line: `dependent module ${d}: through other modules on ${list(inGraph.filter((m) => reachOf(graph, m).includes(d)))}`, more: [] });
  }
  // 3. tests
  const tests = testDrafts(input, input.source, files);
  drafts.push(...tests);
  // 4. failure-modes files
  const fmLines: string[] = [];
  const byFile = new Map<string, string[]>();
  for (const m of touched) {
    const file = failureModesFileOf(m);
    if (file === undefined) { fmLines.push(`No failure-modes file for ${m} (the root module has none).`); continue; }
    const ms = byFile.get(file); if (ms) ms.push(m); else byFile.set(file, [m]);
  }
  for (const [file, ms] of [...byFile].sort((a, b) => byString(a[0], b[0]))) {
    const state = input.failureModes.get(file) ?? { kind: 'absent' };
    if (state.kind === 'absent') { for (const m of ms) fmLines.push(`No failure-modes file for ${m} (${file} not found).`); continue; }
    drafts.push({ kind: 'failure modes', line: `failure modes ${file} (for ${list(ms)}): ${state.kind === 'unreadable' ? `could not be read (${state.reason}); ` : ''}read the modes this change bears on`, more: [] });
  }
  // 5. findings
  const findings = [...input.findings].sort((a, b) => findingNumber(a.path) - findingNumber(b.path) || byString(a.path, b.path));
  for (const f of findings) {
    if (!('text' in f)) continue; // listed under "Not read" below
    const raw = headerValue(readHeader(f.text), 'Status');
    // R-T-025-1, change 2: `unknown` is how a record says a key could not be had (PROCESS.md §2): the finding may be open.
    const status = raw === undefined || /^unknown$/i.test(raw) ? undefined : raw;
    if (status !== undefined && !/^open\b/i.test(status)) continue;
    const why: string[] = [];
    if (textNamesId(f.text, input.task)) why.push(`names ${input.task}`);
    const paths = files.map((c) => c.path).filter((p) => textNamesPath(f.text, p));
    if (paths.length > 0) why.push(`names ${paths.join(', ')}`);
    if (why.length === 0) continue;
    const id = /F-\d+/.exec(f.path)?.[0] ?? f.path;
    drafts.push({ kind: 'finding', line: `finding ${id} (${f.path}): ${titleOf(f.text)} — ${why.join('; ')}${status === undefined ? '; Status could not be read' : ''}`, more: [] });
  }
  // the hint item, last
  if (input.hints.kind === 'section') drafts.push({ kind: 'hints', line: 'lexical hints (lexmap; not facts): the section below; say which rows you opened and what you found', more: [] });

  const items: ImpactItem[] = drafts.map((d, i) => ({ id: `I-${i + 1}`, kind: d.kind, line: d.line, more: d.more }));
  const render = (it: ImpactItem): string[] => [`- **${it.id}** — ${it.line}`, ...it.more.map((m) => `  ${m}`)];
  const unknownTests = items.filter((_, i) => drafts[i]!.testUnknown === true).map((it) => it.id);
  const changedLines = files.length === 0
    ? [`No change since ${input.baseline}.`]
    : [`Changed files: ${files.length}`, ...files.map((f) => {
        const kind = changedKind(f.path);
        const what = kind === 'source' ? `source file, module ${graphModuleOf(f.path)}` : kind === 'test' ? 'test file' : 'names no module';
        return `- ${f.path}${f.exists ? '' : ' (deleted)'} — ${what}`;
      })];
  const incomplete = incompleteItemCount(graph);
  const limits = limitLines(graph);
  // R-T-025-1, change 2: what could not be read is listed with its reason, never taken as absent; definite items stand.
  const notRead = [
    ...(input.findingsUnlisted !== undefined ? [`- ${OUTPUT_DIR}/findings/: could not be listed (${input.findingsUnlisted}); a related finding may be missing`] : []),
    ...findings.filter((f): f is Extract<FindingInput, { unreadable: string }> => 'unreadable' in f).map((f) => `- ${f.path}: could not be read (${f.unreadable}); whether it is a related open finding cannot be told`),
    ...files.filter((f) => f.existsUnknown !== undefined).map((f) => `- ${f.path}: whether it still exists could not be checked (${f.existsUnknown}); taken as present`),
  ];
  const factLines = [
    `Facts: read from git and from the import statements of the source and test files (${plural(graph.readFileCount, 'source file', 'source files')}, ${plural(input.tests.texts.size, 'test file', 'test files')} read). ${SCOPE}`,
    ...(incomplete > 0 ? [`Incomplete: ${plural(incomplete, 'import or file', 'imports or files')} of the repository could not be resolved (listed below); a dependent or a linked test may be missing.`] : []),
    '',
    ...changedLines,
    '',
    `Limits of the graph (imports or files that can hide an edge or a linked test)${limits.length === 0 ? ': none' : ':'}`,
    ...limits,
    ...(notRead.length > 0 ? ['', 'Not read (the items they could give may be missing):', ...notRead] : []),
    ...(unknownTests.length > 0 ? ['', `Linked tests may be incomplete: ${plural(unknownTests.length, 'test file', 'test files')} could not be read, parsed or resolved (${unknownTests.join(', ')}).`] : []),
    ...(fmLines.length > 0 ? ['', ...fmLines] : []),
  ];
  const factItems = items.filter((it) => it.kind !== 'hints');
  const hintItem = items.find((it) => it.kind === 'hints');
  const out = [
    ...head(String(items.length)),
    ...opening,
    '',
    '## Facts',
    '',
    ...factLines,
    '',
    '### Items',
    '',
    ...(factItems.length === 0 ? ['No fact item.'] : factItems.flatMap(render)),
    '',
    '## Hints (lexmap; not facts)',
    '',
    ...(hintItem !== undefined ? [...render(hintItem), ''] : []),
    input.hints.kind === 'section' ? input.hints.text.trimEnd() : `# Lexical neighbors of the candidate (hints, not facts)\n\nUnavailable: ${input.hints.reason}`,
    '',
  ];
  return { items, text: out.join('\n') };
}

/** What the gate and `orient` read from an impact file: its two keys and its item lines. */
export interface ImpactFileRead {
  /** `undefined`: no readable `Candidate` (absent, or `unknown`). */
  readonly candidate: string | undefined;
  /** The `Items` value: a count, `unknown`, or `undefined` when it cannot be read. */
  readonly items: number | 'unknown' | undefined;
  /** The item lines: the id's number and the line after the id. */
  readonly ids: readonly { readonly n: number; readonly line: string }[];
  /** The reason the file states when its impact set is unknown. */
  readonly unknownReason: string | undefined;
}

export function readImpactFile(text: string): ImpactFileRead {
  const h = readHeader(text);
  const c = headerValue(h, 'Candidate');
  const itemsValue = headerValue(h, 'Items');
  const items = itemsValue === undefined ? undefined : /^unknown$/i.test(itemsValue) ? 'unknown' : /^\d+$/.test(itemsValue) ? Number(itemsValue) : undefined;
  const ids: { n: number; line: string }[] = [];
  for (const m of text.matchAll(/^[-*]\s+\*\*I-(\d+)\*\*\s*(?:—|-)?\s*(.*)$/gm)) ids.push({ n: Number(m[1]), line: m[2] ?? '' });
  const reason = /^The impact set is unknown: (.*)$/m.exec(text)?.[1];
  return { candidate: c === undefined || /^unknown$/i.test(c) ? undefined : c, items, ids, unknownReason: reason };
}
