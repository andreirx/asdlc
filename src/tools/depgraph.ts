/**
 * `asdlc depgraph` — the reading half (DDD-001 D-2). Lists the files with git, reads the source files, parses their
 * import forms with the TypeScript compiler API (D-1) and hands plain facts (`SourceFacts`, D-4) to `core/depgraph`,
 * which decides everything else. Writes nothing.
 *
 * The parser is loaded on first use, so the other `asdlc` commands do not load it.
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { execFile } from 'node:child_process';
import { readFile, realpath, stat } from 'node:fs/promises';
import { isAbsolute, join, relative, sep } from 'node:path';
import { promisify } from 'node:util';
import type * as TS from 'typescript';
import { REVIEWER_EXCLUDED } from '../core/layout.js';
import { hasSourceExtension, isTestFile, renderAround, renderDepgraph, type AroundPath, type AroundResult, type ImportFact, type SourceFacts } from '../core/depgraph.js';

const execFileAsync = promisify(execFile);

let tsModule: typeof TS | undefined;
async function typescript(): Promise<typeof TS> {
  if (tsModule === undefined) {
    // A CommonJS package: Node gives it as `default`; a loader that already unwrapped it gives the namespace itself.
    const loaded = (await import('typescript')) as unknown as typeof TS & { default?: typeof TS };
    tsModule = loaded.default ?? loaded;
  }
  return tsModule;
}

function scriptKind(ts: typeof TS, path: string): TS.ScriptKind {
  if (path.endsWith('.tsx')) return ts.ScriptKind.TSX;
  if (path.endsWith('.jsx')) return ts.ScriptKind.JSX;
  if (/\.(js|mjs|cjs)$/.test(path)) return ts.ScriptKind.JS;
  return ts.ScriptKind.TS;
}

/**
 * The import forms of LLR-032 in one parsed file. A specifier counts as literal only when its node is a plain string
 * literal, in all five positions (DDD-001 D-1 as corrected by B-T-023-1): import and export declarations,
 * `import x = require(…)`, a type-position `import(…)`, and an `import(…)`/`require(…)` call. Any other node there,
 * a backtick template included, gives `specifier: null`, which `core/depgraph` reports. Comments and JSDoc are not
 * walked; template substitutions are code and are walked like any expression.
 */
export function importFactsOf(ts: typeof TS, sf: TS.SourceFile): ImportFact[] {
  const out: ImportFact[] = [];
  const line = (n: TS.Node): number => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const literal = (e: TS.Node | undefined): string | null => (e !== undefined && ts.isStringLiteral(e) ? e.text : null);
  const visit = (n: TS.Node): void => {
    if (ts.isImportDeclaration(n)) out.push({ specifier: literal(n.moduleSpecifier), line: line(n) });
    else if (ts.isExportDeclaration(n)) { if (n.moduleSpecifier !== undefined) out.push({ specifier: literal(n.moduleSpecifier), line: line(n) }); }
    else if (ts.isImportEqualsDeclaration(n)) { if (ts.isExternalModuleReference(n.moduleReference)) out.push({ specifier: literal(n.moduleReference.expression), line: line(n) }); }
    else if (ts.isImportTypeNode(n)) out.push({ specifier: ts.isLiteralTypeNode(n.argument) ? literal(n.argument.literal) : null, line: line(n) });
    else if (ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(n.expression) && n.expression.text === 'require'))) {
      out.push({ specifier: literal(n.arguments[0]), line: line(n) });
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return out;
}

/**
 * Parses each text with the TypeScript parser and names the files whose parse reported syntax errors (DDD-007 D-4):
 * the one parse configuration `depgraph`, `impact` and `trace` share. `ts` is the loaded compiler module, for walking
 * the trees; nothing is resolved and nothing is type-checked.
 */
export async function parseTypeScript(texts: ReadonlyMap<string, string>): Promise<{ ts: typeof TS; files: Map<string, TS.SourceFile>; syntaxErrors: string[] }> {
  const ts = await typescript();
  const files = new Map<string, TS.SourceFile>();
  for (const [path, text] of texts) files.set(path, ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, scriptKind(ts, path)));
  // The public way to the parser's diagnostics: a program over the parsed files, no lib, no resolution, no type check.
  const host: TS.CompilerHost = {
    ...ts.createCompilerHost({}),
    getSourceFile: (name) => files.get(name),
    fileExists: (name) => files.has(name),
    readFile: (name) => texts.get(name),
    writeFile: () => undefined,
  };
  const program = ts.createProgram([...files.keys()], { noLib: true, noResolve: true, allowJs: true, jsx: ts.JsxEmit.Preserve, types: [] }, host);
  const syntaxErrors = [...files].filter(([, sf]) => program.getSyntacticDiagnostics(sf).length > 0).map(([path]) => path);
  return { ts, files, syntaxErrors };
}

/** Parses each text and returns its import facts, and the files whose parse reported syntax errors (D-3). */
export async function parseSources(texts: ReadonlyMap<string, string>): Promise<{ imports: Map<string, ImportFact[]>; syntaxErrors: string[] }> {
  const { ts, files, syntaxErrors } = await parseTypeScript(texts);
  const imports = new Map<string, ImportFact[]>();
  for (const [path, sf] of files) imports.set(path, importFactsOf(ts, sf));
  return { imports, syntaxErrors };
}

const firstLine = (cause: unknown): string => {
  const message = (cause as { message?: unknown }).message;
  return (typeof message === 'string' ? message : String(cause)).split('\n').map((l) => l.trim()).find((l) => l !== '') ?? 'unknown error';
};
/** A file read's reason without the absolute path Node appends (`EACCES: permission denied, open '/…'`). */
const readReason = (cause: unknown): string => {
  const line = firstLine(cause);
  const code = (cause as { code?: unknown }).code;
  return typeof code === 'string' && line.startsWith(`${code}: `) ? line.replace(/, \w+ '.*'$/, '') : line;
};

const gitFailure = (what: string, cause: unknown): string => {
  const stderr = (cause as { stderr?: unknown }).stderr;
  return `git ${what} failed: ${firstLine(typeof stderr === 'string' && stderr.trim() !== '' ? stderr : cause)}`;
};

/**
 * `target` is inside `base` (both real paths), or is `base` itself. Outside means a relative path that is absolute,
 * or whose first component is `..`: a directory named `..shared` is inside (R-T-023-2, correction 1).
 */
export function inside(base: string, target: string): boolean {
  const r = relative(base, target);
  return !isAbsolute(r) && r !== '..' && !r.startsWith(`..${sep}`);
}

/**
 * LLR-031 and LLR-034: git's file list, the source files read, and their facts. `unknown` when git cannot list;
 * `not-root` when the root is inside a repository but is not its root (R-T-023-1, change 2): a subtree's files are not
 * the repository's, and a graph of them would present partial facts as the repository's.
 */
export async function readSourceFacts(root: string): Promise<SourceFacts> {
  // Each step says what failed: the root's own path, git, or the path git gave (R-T-023-2, correction 2).
  let realRoot: string;
  try { realRoot = await realpath(root); } catch (cause) { return { kind: 'unknown', reason: `the root ${root} cannot be resolved (${readReason(cause)})` }; }
  let gitTop: string;
  try {
    const { stdout } = await execFileAsync('git', ['-C', root, 'rev-parse', '--show-toplevel'], { encoding: 'utf-8' });
    gitTop = stdout.replace(/\r?\n$/, ''); // git's line end only: a root whose name ends in a space keeps it
  } catch (cause) {
    return { kind: 'unknown', reason: gitFailure('rev-parse --show-toplevel', cause) };
  }
  let top: string;
  try { top = await realpath(gitTop); } catch (cause) { return { kind: 'unknown', reason: `the repository root git gave, ${gitTop}, cannot be resolved (${readReason(cause)})` }; }
  if (top !== realRoot) return { kind: 'not-root', root, repositoryRoot: top };
  let listed: string[];
  try {
    const { stdout } = await execFileAsync('git', ['-C', root, '-c', 'core.quotePath=false', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], { maxBuffer: 64 * 1024 * 1024, encoding: 'utf-8' });
    listed = [...new Set(stdout.split('\0').filter((p) => p !== ''))];
  } catch (cause) {
    return { kind: 'unknown', reason: gitFailure('ls-files', cause) };
  }
  const candidates = listed.filter(hasSourceExtension);
  const sourceFiles = candidates.filter((p) => !isTestFile(p));
  const testFiles = candidates.filter(isTestFile);
  const testFileCount = testFiles.length;
  const texts = new Map<string, string>();
  const unreadable: { path: string; reason: string }[] = [];
  for (const path of sourceFiles) {
    // A listed path is in the repository; what it resolves to may not be (a symbolic link): never read outside the
    // repository (R-T-023-1, change 1). The file stays a source file, so its module is listed; it is reported unread.
    let real: string;
    try { real = await realpath(join(root, path)); } catch (cause) { unreadable.push({ path, reason: readReason(cause) }); continue; }
    if (!inside(realRoot, real)) { unreadable.push({ path, reason: 'it resolves outside the repository; not read' }); continue; }
    try { texts.set(path, await readFile(real, 'utf-8')); }
    catch (cause) { unreadable.push({ path, reason: readReason(cause) }); }
  }
  const { imports, syntaxErrors } = texts.size > 0 ? await parseSources(texts) : { imports: new Map<string, ImportFact[]>(), syntaxErrors: [] };
  return { kind: 'read', sourceFiles, testFileCount, testFiles, imports, unreadable, syntaxErrors };
}

/**
 * The test files' facts that `impact` needs (LLR-042 kind 3; DDD-002 D-4 as corrected by B-T-025-1): each file is read
 * once through the same real-path guard as a source file, its text kept (the requirement ids are read from it in
 * `core/impact`) and parsed with `parseSources`. A file that cannot be read is listed with its reason and has no text,
 * so it is never taken for a readable file that names no requirement.
 */
export interface TestFacts {
  readonly imports: ReadonlyMap<string, readonly ImportFact[]>;
  readonly texts: ReadonlyMap<string, string>;
  readonly unreadable: readonly { readonly path: string; readonly reason: string }[];
  readonly syntaxErrors: readonly string[];
}

export async function readTestFacts(root: string, testFiles: readonly string[]): Promise<TestFacts> {
  const realRoot = await realpath(root);
  const texts = new Map<string, string>();
  const unreadable: { path: string; reason: string }[] = [];
  for (const path of testFiles) {
    let real: string;
    try { real = await realpath(join(root, path)); } catch (cause) { unreadable.push({ path, reason: readReason(cause) }); continue; }
    if (!inside(realRoot, real)) { unreadable.push({ path, reason: 'it resolves outside the repository; not read' }); continue; }
    // A test's text reaches the reviewer (its requirement ids): never through a link into what a reviewer never receives.
    const relReal = relative(realRoot, real).split(sep).join('/');
    if (REVIEWER_EXCLUDED.test(relReal)) { unreadable.push({ path, reason: `it resolves to ${relReal}, a folder a reviewer never receives; not read` }); continue; }
    try { texts.set(path, await readFile(real, 'utf-8')); }
    catch (cause) { unreadable.push({ path, reason: readReason(cause) }); }
  }
  const { imports, syntaxErrors } = texts.size > 0 ? await parseSources(texts) : { imports: new Map<string, ImportFact[]>(), syntaxErrors: [] };
  return { imports, texts, unreadable, syntaxErrors };
}

/** LLR-034: the text of `asdlc depgraph`. */
export async function depgraph(root: string): Promise<string> {
  return renderDepgraph(await readSourceFacts(root));
}

/** LLR-035: the slice around the given paths; each path is checked for an existing directory under the root. */
export async function depgraphAround(root: string, paths: readonly string[]): Promise<AroundResult> {
  const facts = await readSourceFacts(root);
  const around: AroundPath[] = [];
  for (const given of paths) {
    let isExistingDirectory = false;
    try { isExistingDirectory = (await stat(join(root, given))).isDirectory(); } catch { /* not there: read as its text says */ }
    around.push({ given, isExistingDirectory });
  }
  return renderAround(facts, around);
}
