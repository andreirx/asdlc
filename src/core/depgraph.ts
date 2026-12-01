/**
 * The dependency graph's policy, pure (LLR-031 … LLR-035, DDD-001). `tools/depgraph` lists the files with git, reads
 * them and parses their import statements; it hands the facts in as plain data (`SourceFacts`, DDD-001 D-4). This
 * module decides which file is a source file and which module it is in, resolves relative specifiers, builds the
 * edges, computes dependents and reach, selects the slice around given paths, and renders the plain text. It reads
 * no file and calls no process.
 *
 * One rule closes the class of silent loss (LLR-032, correction): a dependency this module cannot establish is never
 * absent in silence. It is an edge, or it is reported (an unresolved relative specifier, a specifier that is not a
 * single string literal, an unreadable file, a file read with syntax errors), and every list it could change carries
 * the incompleteness line.
 *
 * @module core
 * @maturity PROTOTYPE
 */

/** One import form found in a source file. `specifier` is `null` when it is not a single string literal (LLR-032). */
export interface ImportFact {
  readonly specifier: string | null;
  /** 1-based line of the import form's start. */
  readonly line: number;
}

/** What `tools/depgraph` read: git's file list could not be had, or the files and their import facts. */
export type SourceFacts =
  | { readonly kind: 'unknown'; readonly reason: string }
  /** The given root is inside a repository but is not its root (LLR-031 lists files at the repository root). */
  | { readonly kind: 'not-root'; readonly root: string; readonly repositoryRoot: string }
  | {
      readonly kind: 'read';
      /** Repository paths with `/`, of the source files (LLR-031: extensions kept, test files out). */
      readonly sourceFiles: readonly string[];
      readonly testFileCount: number;
      /** The test files of git's list (LLR-031), not read here; `impact` reads them (DDD-002 D-4). */
      readonly testFiles: readonly string[];
      /** Per source file read, the import forms found in it: its keys are exactly the files read. */
      readonly imports: ReadonlyMap<string, readonly ImportFact[]>;
      readonly unreadable: readonly { readonly path: string; readonly reason: string }[];
      /** Source files whose parse reported syntax errors (DDD-001 D-3); their found imports are kept. */
      readonly syntaxErrors: readonly string[];
    };

/** An import that gives no edge and can hide one: a relative specifier with no target, or a non-literal specifier. */
export interface UnresolvedImport {
  readonly file: string;
  readonly line: number;
  /** `null`: not a single string literal. */
  readonly specifier: string | null;
}

/** The resolved graph (LLR-032, LLR-033) with everything that was not followed. */
export interface DepGraph {
  /** Source files actually read (LLR-034: the count labeled "read"); unreadable files are not among them. */
  readonly readFileCount: number;
  readonly testFileCount: number;
  /** Every module, sorted as strings (LLR-034). */
  readonly modules: readonly string[];
  readonly dependsOn: ReadonlyMap<string, readonly string[]>;
  readonly usedBy: ReadonlyMap<string, readonly string[]>;
  /** Per module, the non-relative names its source files import (packages, built-ins, path aliases). */
  readonly nonRelativeNames: ReadonlyMap<string, readonly string[]>;
  readonly unresolved: readonly UnresolvedImport[];
  readonly unreadable: readonly { readonly path: string; readonly reason: string }[];
  readonly syntaxErrors: readonly string[];
}

const SOURCE_EXTENSION = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const APPENDED = ['.ts', '.tsx', '.mts', '.cts', '.d.ts', '.js', '.jsx', '.mjs', '.cjs'];
const JS_TO_TS: Readonly<Record<string, string>> = { '.js': '.ts', '.jsx': '.tsx', '.mjs': '.mts', '.cjs': '.cts' };

/** Code-unit order, so the output is the same bytes on every machine (LLR-034). */
export const byString = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const sorted = (xs: Iterable<string>): string[] => [...xs].sort(byString);

function basename(path: string): string {
  const i = path.lastIndexOf('/');
  return i < 0 ? path : path.slice(i + 1);
}
function dirname(path: string): string {
  const i = path.lastIndexOf('/');
  return i < 0 ? '.' : path.slice(0, i);
}

/** A file whose name ends in one of the LLR-031 extensions (`.d.ts` included). */
export function hasSourceExtension(path: string): boolean {
  return SOURCE_EXTENSION.test(path);
}

/** LLR-031: `.test.` or `.spec.` in the file name, or a file under a directory named `__tests__`. */
export function isTestFile(path: string): boolean {
  const name = basename(path);
  return name.includes('.test.') || name.includes('.spec.') || path.split('/').slice(0, -1).includes('__tests__');
}

/**
 * LLR-031: the module of a source file is the directory that holds it, as a repository path; `.` for the root. Not
 * `orient`'s `moduleOf`, which names the ledger's module by the first path segment (task.md, F-029 point 1).
 */
export function graphModuleOf(file: string): string {
  return dirname(file);
}

/**
 * A repository path with `.` and `..` segments folded; `undefined` when it leaves the repository (DDD-003 D-3: shared
 * by LLR-035's `modulesNamedBy` and `level`'s scope reading). A leading `/` is not rejected here: callers do that.
 */
export function foldPath(path: string): string | undefined {
  const out: string[] = [];
  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') { if (out.length === 0) return undefined; out.pop(); continue; }
    out.push(part);
  }
  return out.length === 0 ? '.' : out.join('/');
}

/** LLR-032: `./…`, `../…`, `.` or `..`. */
export function isRelativeSpecifier(specifier: string): boolean {
  return specifier === '.' || specifier === '..' || specifier.startsWith('./') || specifier.startsWith('../');
}

/**
 * LLR-032 resolution: against the importing file's directory, the first candidate that is a source file — the path
 * itself; a `.js`/`.jsx`/`.mjs`/`.cjs` path with the matching TypeScript extension; the path with each extension
 * appended; the path as a directory with `index` and each extension. `undefined` when none is a source file.
 */
export function resolveRelative(fromFile: string, specifier: string, sourceFiles: ReadonlySet<string>): string | undefined {
  const base = foldPath(`${dirname(fromFile)}/${specifier}`);
  if (base === undefined) return undefined;
  const dir = base === '.' ? '' : `${base}/`;
  const indexes = APPENDED.map((e) => `${dir}index${e}`);
  // A specifier that names a directory (`../pkg/`, `.`, `..`, `./sub/..`) has only the directory candidates:
  // `../pkg/` never names `pkg.ts` (R-T-023-1, change 3).
  if (/(^|\/)\.{0,2}$/.test(specifier)) return indexes.find((c) => sourceFiles.has(c));
  const candidates: string[] = [base];
  const ext = /\.(js|jsx|mjs|cjs)$/.exec(base)?.[0];
  if (ext !== undefined) candidates.push(base.slice(0, -ext.length) + JS_TO_TS[ext]);
  for (const e of APPENDED) candidates.push(base + e);
  candidates.push(...indexes);
  return candidates.find((c) => sourceFiles.has(c));
}

const push = (m: Map<string, Set<string>>, k: string, v: string): void => {
  const s = m.get(k); if (s) s.add(v); else m.set(k, new Set([v]));
};
const frozen = (m: Map<string, Set<string>>, keys: readonly string[]): Map<string, readonly string[]> =>
  new Map(keys.map((k) => [k, sorted(m.get(k) ?? [])]));

/** LLR-032 and LLR-033: modules, edges, dependents, and what was not followed. */
export function buildGraph(facts: Extract<SourceFacts, { kind: 'read' }>): DepGraph {
  const sourceSet = new Set(facts.sourceFiles);
  const modules = sorted(new Set(facts.sourceFiles.map(graphModuleOf)));
  const dependsOn = new Map<string, Set<string>>();
  const usedBy = new Map<string, Set<string>>();
  const names = new Map<string, Set<string>>();
  const unresolved: UnresolvedImport[] = [];
  for (const file of sorted(facts.imports.keys())) {
    const from = graphModuleOf(file);
    for (const fact of facts.imports.get(file) ?? []) {
      if (fact.specifier === null) { unresolved.push({ file, line: fact.line, specifier: null }); continue; }
      if (!isRelativeSpecifier(fact.specifier)) { push(names, from, fact.specifier); continue; }
      const target = resolveRelative(file, fact.specifier, sourceSet);
      if (target === undefined) { unresolved.push({ file, line: fact.line, specifier: fact.specifier }); continue; }
      const to = graphModuleOf(target);
      if (to !== from) { push(dependsOn, from, to); push(usedBy, to, from); }
    }
  }
  unresolved.sort((a, b) => byString(a.file, b.file) || a.line - b.line);
  return {
    readFileCount: facts.imports.size,
    testFileCount: facts.testFileCount,
    modules,
    dependsOn: frozen(dependsOn, modules),
    usedBy: frozen(usedBy, modules),
    nonRelativeNames: frozen(names, modules),
    unresolved,
    unreadable: [...facts.unreadable].sort((a, b) => byString(a.path, b.path)),
    syntaxErrors: sorted(facts.syntaxErrors),
  };
}

/** LLR-033: every module that depends on `module` directly or through others; never `module` itself. */
export function reachOf(graph: DepGraph, module: string): string[] {
  const seen = new Set<string>();
  const stack = [module];
  while (stack.length > 0) {
    for (const user of graph.usedBy.get(stack.pop()!) ?? []) {
      if (user !== module && !seen.has(user)) { seen.add(user); stack.push(user); }
    }
  }
  return sorted(seen);
}

/** LLR-034 (correction): the items that can hide an edge anywhere in the repository. */
export function incompleteItemCount(graph: DepGraph): number {
  return graph.unresolved.length + graph.unreadable.length + graph.syntaxErrors.length;
}

/** A path given to `--around`, read by `tools/depgraph`: its text and whether it is an existing directory. */
export interface AroundPath {
  readonly given: string;
  readonly isExistingDirectory: boolean;
}

/**
 * LLR-035: the modules a path names. The path is read relative to the root with its `.` and `..` segments folded
 * (R-T-023-1, change 3); a path that leaves the root, or an absolute path, names no module. A path that ended in `/`,
 * or is an existing directory, names every module equal to it or below it (`.` names every module); any other path is
 * a file, existing or not, and names the module of its directory when that directory is a module.
 */
export function modulesNamedBy(path: AroundPath, modules: readonly string[]): string[] {
  if (path.given.startsWith('/')) return [];
  const p = foldPath(path.given);
  if (p === undefined) return [];
  const endedInSlash = /(^|\/)\.{0,2}$/.test(path.given);
  if (endedInSlash || path.isExistingDirectory || p === '.') {
    return p === '.' ? [...modules] : modules.filter((m) => m === p || m.startsWith(`${p}/`));
  }
  const dir = dirname(p);
  return modules.includes(dir) ? [dir] : [];
}

/** The slice of LLR-035: the touched modules, and the paths that name none. */
export interface Slice {
  readonly touched: readonly string[];
  readonly namingNothing: readonly string[];
}

export function selectAround(graph: DepGraph, paths: readonly AroundPath[]): Slice {
  const touched = new Set<string>();
  const namingNothing: string[] = [];
  for (const path of paths) {
    const named = modulesNamedBy(path, graph.modules);
    if (named.length === 0) namingNothing.push(path.given);
    for (const m of named) touched.add(m);
  }
  return { touched: sorted(touched), namingNothing };
}

const list = (xs: readonly string[]): string => (xs.length === 0 ? 'none' : xs.join(', '));
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

function counts(graph: DepGraph): string {
  return `${plural(graph.readFileCount, 'source file', 'source files')} read, ${plural(graph.testFileCount, 'test file', 'test files')} not read`;
}

/** LLR-034 (correction): the scope statement, part of every opening line, early returns included (R-T-023-1, change 6). */
export const SCOPE = 'Scope: the lists cover relative imports resolved to source files; non-relative names (packages, built-ins, path aliases) are not followed.';

/** LLR-034 (correction): the incompleteness line, right after the opening line, when an item exists. */
function incompleteLines(graph: DepGraph): string[] {
  const n = incompleteItemCount(graph);
  return n === 0 ? [] : [`Incomplete: ${plural(n, 'import or file', 'imports or files')} could not be resolved (listed under "Not followed" and "Not resolved"); every "used by" and "reaches", and the "depends on" of the modules that hold them, may be incomplete.`];
}

function unresolvedLine(u: UnresolvedImport): string {
  return u.specifier === null
    ? `  ${u.file}:${u.line}: the specifier is not a single string literal`
    : `  ${u.file}:${u.line}: '${u.specifier}' resolves to no source file`;
}

/** "Not followed" and "Not resolved" (LLR-034); `names` are the non-relative names to show. */
function tailLines(graph: DepGraph, names: readonly string[]): string[] {
  const out = ['', 'Not followed'];
  out.push(`  non-relative names: ${list(names)}`);
  if (graph.unresolved.length === 0) out.push('  unresolved or non-literal imports: none');
  else for (const u of graph.unresolved) out.push(unresolvedLine(u));
  if (graph.unreadable.length > 0 || graph.syntaxErrors.length > 0) {
    out.push('', 'Not resolved');
    for (const u of graph.unreadable) out.push(`  ${u.path}: could not be read (${u.reason})`);
    for (const f of graph.syntaxErrors) out.push(`  ${f}: read with syntax errors; its imports may be incomplete`);
  }
  return out;
}

function allNames(graph: DepGraph, modules: readonly string[]): string[] {
  return sorted(new Set(modules.flatMap((m) => graph.nonRelativeNames.get(m) ?? [])));
}

/**
 * What the facts say when there is no graph to give: the file list is unknown, the root is not the repository's root,
 * or there is no source file. `undefined` when there is a graph. One sentence, without the scope statement.
 */
function noGraph(facts: SourceFacts): string | undefined {
  if (facts.kind === 'unknown') return `the file list is unknown (${facts.reason})`;
  if (facts.kind === 'not-root') return `${facts.root} is not the root of its git repository (the root is ${facts.repositoryRoot}); the graph is given for a repository root only`;
  if (facts.sourceFiles.length === 0) return `no TypeScript or JavaScript source file was found (${plural(facts.testFileCount, 'test file', 'test files')} not read)`;
  return undefined;
}

/** LLR-034: the whole graph as plain text, labeled as facts. */
export function renderDepgraph(facts: SourceFacts): string {
  const head = 'depgraph — facts';
  const none = noGraph(facts);
  if (none !== undefined || facts.kind !== 'read') return `${head}: ${none ?? ''}. No module is listed. ${SCOPE}\n`;
  const graph = buildGraph(facts);
  const out = [`${head}: module dependencies read from the import statements of the source files (${counts(graph)}). ${SCOPE}`, ...incompleteLines(graph), '', `Modules: ${graph.modules.length}`];
  const others = graph.modules.length - 1;
  for (const m of graph.modules) {
    const reach = reachOf(graph, m);
    out.push('', m, `  depends on: ${list(graph.dependsOn.get(m) ?? [])}`, `  used by: ${list(graph.usedBy.get(m) ?? [])}`,
      `  reaches ${reach.length} of ${others}: ${list(reach)}`);
  }
  out.push(...tailLines(graph, allNames(graph, graph.modules)));
  return `${out.join('\n')}\n`;
}

/** The slice of LLR-035 as `orient` and the command need it: the text, and the modules it touches. */
export interface AroundResult {
  readonly text: string;
  /**
   * `no-path`: no path was given. `unknown`: no graph could be had (the file list is unknown, or the root is not the
   * repository's root; `reason` says which), so no path is matched. `no-source`: there is no source file, so no path
   * names a module. `slice`: the graph was read and the paths matched against it.
   */
  readonly kind: 'no-path' | 'unknown' | 'no-source' | 'slice';
  readonly reason?: string;
  readonly touched: readonly string[];
}

/** LLR-035: the touched modules of the given paths and their direct dependents, as plain text labeled as facts. */
export function renderAround(facts: SourceFacts, paths: readonly AroundPath[]): AroundResult {
  const head = 'depgraph --around — facts';
  if (paths.length === 0) return { kind: 'no-path', touched: [], text: `${head}: no path was given. ${SCOPE}\n` };
  const pathsLine = `Paths: ${paths.map((p) => p.given).join(', ')}`;
  const none = noGraph(facts);
  if (none !== undefined || facts.kind !== 'read') {
    if (facts.kind !== 'read') {
      // An unknown file list does not establish that a path names no module: the paths are listed, not judged.
      return { kind: 'unknown', reason: none ?? '', touched: [], text: `${head}: ${none ?? ''}; no path is matched to a module. ${SCOPE}\n\n${pathsLine}\n` };
    }
    // An empty source list does establish it: every path names no module.
    const out = [`${head}: ${none}. ${SCOPE}`, '', pathsLine, '', 'Touched modules: 0', '', ...paths.map((p) => `${p.given}: names no module`)];
    return { kind: 'no-source', touched: [], text: `${out.join('\n')}\n` };
  }
  const graph = buildGraph(facts);
  const slice = selectAround(graph, paths);
  const touchedSet = new Set(slice.touched);
  const outside = sorted(new Set(slice.touched.flatMap((m) => graph.usedBy.get(m) ?? []).filter((m) => !touchedSet.has(m))));
  const out = [`${head}: the modules of the given paths and their direct dependents, read from the import statements of the source files (${counts(graph)}). ${SCOPE}`,
    ...incompleteLines(graph), '', pathsLine, '', `Touched modules: ${slice.touched.length}`];
  for (const m of slice.touched) out.push('', m, `  used by: ${list(graph.usedBy.get(m) ?? [])}`);
  out.push('', `Direct dependents outside the touched modules: ${list(outside)}`);
  for (const p of slice.namingNothing) out.push(`${p}: names no module`);
  // Non-relative names hide no dependent of a touched module: only the touched modules' own (LLR-035, correction).
  out.push(...tailLines(graph, allNames(graph, slice.touched)));
  return { kind: 'slice', touched: slice.touched, text: `${out.join('\n')}\n` };
}
