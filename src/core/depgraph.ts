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
  | {
      readonly kind: 'read';
      /** Repository paths with `/`, of the source files (LLR-031: extensions kept, test files out). */
      readonly sourceFiles: readonly string[];
      readonly testFileCount: number;
      /** Per readable source file, the import forms found in it. */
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
  readonly sourceFileCount: number;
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

/** A repository path with `.` and `..` segments folded; `undefined` when it leaves the repository. */
function normalize(path: string): string | undefined {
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
  const base = normalize(`${dirname(fromFile)}/${specifier}`);
  if (base === undefined) return undefined;
  const candidates: string[] = [base];
  const ext = /\.(js|jsx|mjs|cjs)$/.exec(base)?.[0];
  if (ext !== undefined) candidates.push(base.slice(0, -ext.length) + JS_TO_TS[ext]);
  for (const e of APPENDED) candidates.push(base + e);
  const dir = base === '.' ? '' : `${base}/`;
  for (const e of APPENDED) candidates.push(`${dir}index${e}`);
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
    sourceFileCount: facts.sourceFiles.length,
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
 * LLR-035: the modules a path names. A leading `./` and a trailing `/` are taken off. A path that ended in `/`, or is
 * an existing directory, names every module equal to it or below it (`.` names every module); any other path is a file,
 * existing or not, and names the module of its directory when that directory is a module.
 */
export function modulesNamedBy(path: AroundPath, modules: readonly string[]): string[] {
  let p = path.given;
  while (p.startsWith('./')) p = p.slice(2);
  const endedInSlash = p.endsWith('/');
  while (p.endsWith('/')) p = p.slice(0, -1);
  if (p === '') p = '.';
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
  return `${plural(graph.sourceFileCount, 'source file', 'source files')} read, ${plural(graph.testFileCount, 'test file', 'test files')} not read`;
}

/** LLR-034 (correction): the scope statement, always, and the incompleteness line when an item exists. */
function scopeLines(graph: DepGraph): string[] {
  const lines = ['Scope: the lists cover relative imports resolved to source files; non-relative names (packages, built-ins, path aliases) are not followed.'];
  const n = incompleteItemCount(graph);
  if (n > 0) {
    lines.push(`Incomplete: ${plural(n, 'import or file', 'imports or files')} could not be resolved (listed under "Not followed" and "Not resolved"); every "used by" and "reaches", and the "depends on" of the modules that hold them, may be incomplete.`);
  }
  return lines;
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

/** The text of `asdlc depgraph` when git's file list is unknown, or when there is no source file (LLR-034). */
function emptyText(facts: SourceFacts, head: string): string | undefined {
  if (facts.kind === 'unknown') return `${head}: the file list is unknown (${facts.reason}). No module is listed.\n`;
  if (facts.sourceFiles.length === 0) {
    return `${head}: no TypeScript or JavaScript source file was found (${plural(facts.testFileCount, 'test file', 'test files')} not read).\n`;
  }
  return undefined;
}

/** LLR-034: the whole graph as plain text, labeled as facts. */
export function renderDepgraph(facts: SourceFacts): string {
  const head = 'depgraph — facts';
  const empty = emptyText(facts, head);
  if (empty !== undefined || facts.kind === 'unknown') return empty ?? '';
  const graph = buildGraph(facts);
  const out = [`${head}: module dependencies read from the import statements of the source files (${counts(graph)}).`, ...scopeLines(graph), '', `Modules: ${graph.modules.length}`];
  const others = graph.modules.length - 1;
  for (const m of graph.modules) {
    const reach = reachOf(graph, m);
    out.push('', m, `  depends on: ${list(graph.dependsOn.get(m) ?? [])}`, `  used by: ${list(graph.usedBy.get(m) ?? [])}`,
      `  reaches ${reach.length} of ${others}: ${list(reach)}`);
  }
  out.push(...tailLines(graph, allNames(graph, graph.modules)));
  return `${out.join('\n')}\n`;
}

/** The slice of LLR-035 as `orient` and the command need it: the text, and how many modules it touches. */
export interface AroundResult {
  readonly text: string;
  /** `unknown`: the file list could not be had (its reason is in `reason`). */
  readonly kind: 'unknown' | 'no-source' | 'no-path' | 'slice';
  readonly reason?: string;
  readonly touched: readonly string[];
}

/** LLR-035: the touched modules of the given paths and their direct dependents, as plain text labeled as facts. */
export function renderAround(facts: SourceFacts, paths: readonly AroundPath[]): AroundResult {
  const head = 'depgraph --around — facts';
  if (facts.kind === 'unknown') return { kind: 'unknown', reason: facts.reason, touched: [], text: emptyText(facts, head)! };
  if (paths.length === 0) return { kind: 'no-path', touched: [], text: `${head}: no path was given.\n` };
  const empty = emptyText(facts, head);
  if (empty !== undefined) return { kind: 'no-source', touched: [], text: empty };
  const graph = buildGraph(facts);
  const slice = selectAround(graph, paths);
  const touchedSet = new Set(slice.touched);
  const outside = sorted(new Set(slice.touched.flatMap((m) => graph.usedBy.get(m) ?? []).filter((m) => !touchedSet.has(m))));
  const out = [`${head}: the modules of the given paths and their direct dependents, read from the import statements of the source files (${counts(graph)}).`,
    ...scopeLines(graph), '', `Paths: ${paths.map((p) => p.given).join(', ')}`, '', `Touched modules: ${slice.touched.length}`];
  for (const m of slice.touched) out.push('', m, `  used by: ${list(graph.usedBy.get(m) ?? [])}`);
  out.push('', `Direct dependents outside the touched modules: ${list(outside)}`);
  for (const p of slice.namingNothing) out.push(`${p}: names no module`);
  // Non-relative names hide no dependent of a touched module: only the touched modules' own (LLR-035, correction).
  out.push(...tailLines(graph, allNames(graph, slice.touched)));
  return { kind: 'slice', touched: slice.touched, text: `${out.join('\n')}\n` };
}
