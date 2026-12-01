/**
 * The reading half of the trace at B and A (DDD-007 D-2, D-4): the task's change (LLR-041's, through `changedFiles`),
 * the text of each changed source file, the test cases of the test files read, and the names of the requirement
 * folders. It decides nothing: `core/trace` does. `tools/gate` calls it for the gate and for `asdlc trace`.
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { readdir, realpath } from 'node:fs/promises';
import { join } from 'node:path';
import type * as TS from 'typescript';
import { changedKind } from '../core/impact.js';
import { INPUT_DIR, OUTPUT_DIR } from '../core/layout.js';
import { insideRepository, repoPath, testsListedAtDepth, type CodeItem, type FileRead, type Listing, type TestCase, type TestCases, type TraceDepthFacts } from '../core/trace.js';
import { BLANK_START_COMMIT, resolveStartCommit, startCommitNotACommit } from './candidate.js';
import { parseTypeScript } from './depgraph.js';
import { changedFiles, readInside } from './impact.js';

const firstLine = (cause: unknown): string => {
  const message = (cause as { message?: unknown }).message;
  return (typeof message === 'string' ? message : String(cause)).split('\n').map((l) => l.trim()).find((l) => l !== '') ?? 'unknown error';
};
const isAbsent = (cause: unknown): boolean => ['ENOENT', 'ENOTDIR'].includes(String((cause as { code?: unknown }).code));

const MODIFIERS = new Set(['only', 'skip', 'todo', 'each', 'concurrent']);

/** `it`/`test` or `describe` as the root of a callee (`it`, `it.only`, `describe.skip.each`), else `undefined`. */
function rootOf(ts: typeof TS, e: TS.Expression): 'test' | 'describe' | undefined {
  if (ts.isIdentifier(e)) return e.text === 'it' || e.text === 'test' ? 'test' : e.text === 'describe' ? 'describe' : undefined;
  if (ts.isPropertyAccessExpression(e) && MODIFIERS.has(e.name.text)) return rootOf(ts, e.expression);
  return undefined;
}

/** DDD-007 D-4: the kind of a call, or `undefined`. `it.each(table)('title', fn)` is the outer call; the inner one is not a case. */
function callKind(ts: typeof TS, call: TS.CallExpression): 'test' | 'describe' | undefined {
  const parent = call.parent;
  if (parent !== undefined && ts.isCallExpression(parent) && parent.expression === call) return undefined;
  const callee = call.expression;
  if (ts.isCallExpression(callee)) {
    const inner = callee.expression;
    return ts.isPropertyAccessExpression(inner) && inner.name.text === 'each' ? rootOf(ts, inner) : undefined;
  }
  return rootOf(ts, callee);
}

/** The test cases of one parsed file (LLR-052 "The test cases"). */
export function testCasesOfFile(ts: typeof TS, sf: TS.SourceFile): TestCase[] {
  const out: TestCase[] = [];
  const titleOf = (a: TS.Expression | undefined): string =>
    a === undefined ? '' : ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a) ? a.text : a.getText(sf);
  const visit = (n: TS.Node, describes: readonly string[]): void => {
    if (ts.isCallExpression(n)) {
      const kind = callKind(ts, n);
      if (kind === 'describe') {
        const title = n.arguments[0]?.getText(sf) ?? '';
        ts.forEachChild(n, (c) => visit(c, [...describes, title]));
        return;
      }
      if (kind === 'test') {
        out.push({ line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, title: titleOf(n.arguments[0]), callText: n.getText(sf), describeTitles: describes });
      }
    }
    ts.forEachChild(n, (c) => visit(c, describes));
  };
  visit(sf, []);
  return out;
}

/** Parses the texts once (the `depgraph` parse) and gives each file's test cases, or "does not parse". */
export async function testCasesOf(texts: ReadonlyMap<string, string>): Promise<Map<string, TestCases>> {
  const out = new Map<string, TestCases>();
  if (texts.size === 0) return out;
  const { ts, files, syntaxErrors } = await parseTypeScript(texts);
  for (const [path, sf] of files) out.set(path, syntaxErrors.includes(path) ? { kind: 'unknown', reason: 'does not parse' } : { kind: 'cases', cases: testCasesOfFile(ts, sf) });
  return out;
}

async function listing(root: string, rel: string, folders: boolean): Promise<Listing> {
  try {
    const entries = await readdir(join(root, rel), { withFileTypes: true });
    return { kind: 'names', names: entries.filter((e) => (folders ? e.isDirectory() : !e.isDirectory())).map((e) => e.name).sort() };
  } catch (cause) {
    return isAbsent(cause) ? { kind: 'names', names: [] } : { kind: 'unreadable', reason: firstLine(cause) };
  }
}

/**
 * Everything `core/trace` needs beyond the gate's existing trace facts. `taskText`: the task record, whose `Tests` line
 * is read by `testsListedAtDepth` before any file is opened (R-T-027-2 change 2); `llrRecords`: every LLR file read;
 * `unreadableLlrs`: the LLR files that are listed and could not be read. Each test path is read once, by its
 * `repoPath`; a path outside the repository is reported as written and not read (R-T-027-1 change 4, R-T-027-2 change 1).
 */
export async function gatherTraceDepth(root: string, statusText: string, taskText: string | undefined, llrRecords: readonly { path: string; text: string }[], unreadableLlrs: readonly string[]): Promise<TraceDepthFacts> {
  const realRoot = await realpath(root);
  const start = await resolveStartCommit(root, statusText);
  const basis = start.kind === 'commit' ? start.id : 'HEAD';
  const baseline = start.kind === 'commit' ? `the start commit ${start.id}`
    : start.kind === 'unreadable' ? `the start commit ${start.value}`
      : start.blank ? `HEAD (${BLANK_START_COMMIT}: the change is taken against HEAD)` : 'HEAD (no start commit recorded)';

  const testFiles = new Map<string, FileRead>();
  let change: TraceDepthFacts['change'];
  if (start.kind === 'unreadable') change = { kind: 'unknown', reason: startCommitNotACommit(start.value) };
  else {
    const listed = await changedFiles(root, basis);
    if (listed.kind === 'unknown') change = listed;
    else {
      const code: CodeItem[] = [];
      const changedTests: string[] = [];
      for (const f of listed.files) {
        const kind = changedKind(f.path);
        if (kind === 'test' && f.exists) {
          const p = repoPath(f.path);
          changedTests.push(p);
          // a failed existence check is kept with its reason: it is not a deletion (R-T-027-1 change 2)
          if (f.existsUnknown !== undefined) testFiles.set(p, { kind: 'unreadable', reason: f.existsUnknown });
        }
        if (kind !== 'source' || !f.exists) continue; // a deleted source file has no text to name a requirement
        if (f.existsUnknown !== undefined) { code.push({ path: f.path, unreadable: f.existsUnknown }); continue; }
        const r = await readInside(realRoot, root, f.path);
        if (r.kind === 'text') code.push({ path: f.path, text: r.text });
        else if (r.kind === 'unreadable') code.push({ path: f.path, unreadable: r.reason });
      }
      code.sort((a, b) => a.path.localeCompare(b.path));
      change = { kind: 'known', code, changedTests: [...new Set(changedTests)].sort() };
    }
  }

  const testPaths = [...new Set([...(testsListedAtDepth(taskText) ?? []), ...(change.kind === 'known' ? change.changedTests : [])])].sort();
  const texts = new Map<string, string>();
  for (const p of testPaths) {
    if (testFiles.has(p)) continue;
    if (!insideRepository(p)) { testFiles.set(p, { kind: 'unreadable', reason: 'not a path inside the repository (absolute, or leaving it); not read' }); continue; }
    const r = await readInside(realRoot, root, p);
    testFiles.set(p, r.kind === 'text' ? { kind: 'text', text: r.text } : r.kind === 'absent' ? { kind: 'absent' } : { kind: 'unreadable', reason: r.reason });
    if (r.kind === 'text') texts.set(p, r.text);
  }

  return {
    baseline,
    change,
    testFiles: new Map([...testFiles].sort(([a], [b]) => a.localeCompare(b))),
    testCases: await testCasesOf(texts),
    requirementFiles: {
      llr: await listing(root, `${OUTPUT_DIR}/llr`, false),
      tasks: await listing(root, `${OUTPUT_DIR}/tasks`, true),
      hlr: await listing(root, `${INPUT_DIR}/hlr`, false),
    },
    llrRecords,
    unreadableLlrs,
  };
}
