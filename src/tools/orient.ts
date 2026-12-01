/**
 * `orient --role <r> --task <T> [--purpose p] [--run id] [--record path] [--content]`
 * — a role's pack (PROCESS.md §3, prompts/packs.md) resolved to files, its
 * size, what could not be resolved, and the legal next transitions. The one
 * thing every role session runs first. Reports; never fails for a format
 * problem (§2); `unknown` where the files do not say.
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, readdir, readFile, realpath, stat } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve } from 'node:path';
import { promisify } from 'node:util';
import { INPUT_DIR, OUTPUT_DIR, PROMPTS_DIR, REVIEWER_EXCLUDED, REVIEWER_EXCLUDED_DIRS, REVIEWS_DIR, TASKS_DIR, TRANSCRIPTS_DIR, VERIFICATION_DIR, taskDir, transcriptRelPath } from '../core/layout.js';
import { packWords, neverSees, parsePacks } from '../core/packs.js';
import { textNamesId } from '../core/record.js';
import { headerList, headerValue, readHeader, UNKNOWN } from '../core/record.js';
import { legalTransitions, parseStatus, type Level, type Purpose, type Role } from '../core/task.js';
import { impactFileOf, readImpactFile } from '../core/impact.js';
import { inFilesScope } from '../core/candidate.js';
import { BLANK_START_COMMIT, currentCandidateOfTask, resolveStartCommit, startCommitNotACommit } from './candidate.js';
import { depgraphAround } from './depgraph.js';

const execFileAsync = promisify(execFile);

export interface OrientArgs {
  readonly root: string;
  readonly role: Role;
  readonly task: string;
  readonly purpose?: Purpose;
  readonly run?: string;
  readonly record?: string;
}

export interface PackFile { readonly path: string; readonly bytes: number; readonly selector: string; readonly text: string; readonly sha256: string }
export interface Orientation {
  readonly files: readonly PackFile[];
  readonly bytes: number;
  /** selector → why nothing resolved */
  readonly missing: readonly { selector: string; note: string }[];
  readonly state: string;
  readonly level: string;
  readonly transitions: readonly { to: string; exit: string }[];
  readonly never: string;
}

/** A file read that stays inside the repository, or says why not (a path a record names is a claim, not a right). */
type ContainedRead = { kind: 'text'; text: string } | { kind: 'missing' } | { kind: 'outside' };
function within(base: string, target: string): boolean {
  const r = relative(base, target);
  return r !== '' && !r.startsWith('..') && !isAbsolute(r);
}
async function readContained(root: string, rel: string): Promise<ContainedRead> {
  const abs = resolve(root, rel);
  if (!within(resolve(root), abs)) return { kind: 'outside' };            // lexical: `../x`, absolute paths
  let real: string;
  try { real = await realpath(abs); } catch { return { kind: 'missing' }; }
  if (!within(await realpath(root), real)) return { kind: 'outside' };    // a symlink that leaves the repository
  try { return { kind: 'text', text: await readFile(real, 'utf-8') }; } catch { return { kind: 'missing' }; }
}
async function readOpt(root: string, rel: string): Promise<string | undefined> {
  const r = await readContained(root, rel);
  return r.kind === 'text' ? r.text : undefined;
}
/** `git diff <args>` at `root`, paths as written; its standard output. */
async function gitDiff(root: string, args: readonly string[]): Promise<string> {
  return (await execFileAsync('git', ['-C', root, '-c', 'core.quotePath=false', 'diff', ...args], { maxBuffer: 64 * 1024 * 1024 })).stdout;
}
/** A task's status.md, the file the tracked half leaves out with `:(exclude,glob)<TASKS_DIR>/*\/status.md`. */
const TASK_STATUS_FILE = new RegExp(`^${TASKS_DIR.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/[^/]+/status\\.md$`);
/**
 * The tracked change since `basis` of the paths in `scope` (DDD-004 D-1): git lists the changed names under `listed`
 * (with the exclusions), `inFilesScope` keeps those in scope, and only the kept names reach git, each as a literal
 * pathspec. A `Files` path is never given to git, so it is never read as a glob nor refused as outside the repository.
 * No kept name: `''`, without a second call (a diff with no pathspec would be the whole tree).
 */
async function trackedDiffInFiles(root: string, basis: string, scope: readonly string[], listed: readonly string[]): Promise<string> {
  const names = (await gitDiff(root, ['--name-only', '-z', '--no-renames', basis, '--', ...listed])).split('\0').filter((p) => p !== '' && inFilesScope(p, scope));
  return names.length === 0 ? '' : gitDiff(root, ['--no-color', '--no-ext-diff', basis, '--', ...names.map((p) => `:(literal)${p}`)]);
}
/**
 * A `Files` path left out of the `diff` commands (LLR-047; DDD-005 D-2 as corrected by B-T-036-1): absolute, or its
 * first component is `..`. Git refuses such a pathspec (exit 128), and `inFilesScope` selects nothing for it. Tested on
 * the spelling, by components: `..shared/x` and `.` stay.
 */
const leftOutOfCommands = (path: string): boolean => isAbsolute(path) || path === '..' || path.startsWith('../');
/** One word for a POSIX shell: single-quoted, a `'` inside written `'\''` (DDD-005 D-3). */
const shellWord = (word: string): string => `'${word.replace(/'/g, `'\\''`)}'`;
/**
 * The text of the `diff` item (LLR-047): the basis, the `Files`, the change digest, and the two commands that print the
 * change, never the change itself. `pathspecs` are the git pathspecs, unquoted; the scope and exclusions are the
 * caller's. Pure: it runs nothing.
 */
function diffCommandsText(basis: { id: string; words: string }, files: string, pathspecs: readonly string[], digest: string): string {
  const specs = pathspecs.map(shellWord).join(' ');
  return [
    "The task's change is not in this pack. Run these two commands at the repository root and read their output;",
    'read each untracked file the second one lists.',
    '',
    `Basis: ${basis.id} (${basis.words})`,
    `Files: ${files}`,
    `Change digest: ${digest}`,
    '',
    'Tracked changes since the basis, committed or not:',
    `git -c core.quotePath=false diff --no-color --no-ext-diff ${basis.id} -- ${specs}`,
    '',
    'Untracked files in scope:',
    `git -c core.quotePath=false ls-files --others --exclude-standard -- ${specs}`,
    '',
  ].join('\n');
}
async function listDir(root: string, rel: string): Promise<string[]> {
  try { return (await readdir(join(root, rel))).sort(); } catch { return []; }
}
/** The highest-numbered `<prefix><n>.md` is the newest (names carry facts). */
export function newest(names: readonly string[], prefix: string): string | undefined {
  let best: { n: number; name: string } | undefined;
  for (const name of names) {
    if (!name.startsWith(prefix) || !name.endsWith('.md')) continue;
    const n = Number(name.slice(prefix.length, -3));
    if (Number.isInteger(n) && (best === undefined || n > best.n)) best = { n, name };
  }
  return best?.name;
}
type Header = ReturnType<typeof readHeader>;
/**
 * The records under `dir` that a selector gathers by `key`, a key the records hold (LLR-021), by name. `members`: the
 * key is readable and `selects` the record. `possible`: the key cannot be read (or the file's text cannot be read) and
 * `mayBelong` does not exclude the record — it may be a member; it is reported, never delivered.
 */
async function gatherByKey(root: string, dir: string, key: string, selects: (h: Header) => boolean,
  mayBelong: (h: Header, text: string) => boolean = () => true): Promise<{ members: string[]; possible: string[] }> {
  const members: string[] = [];
  const possible: string[] = [];
  for (const name of await listDir(root, dir)) {
    if (!name.endsWith('.md') || name === 'README.md') continue;
    const rel = `${dir}/${name}`;
    const text = await readOpt(root, rel);
    if (text === undefined) { possible.push(rel); continue; }
    const h = readHeader(text);
    if (headerValue(h, key) === undefined) { if (mayBelong(h, text)) possible.push(rel); }
    else if (selects(h)) members.push(rel);
  }
  return { members, possible };
}
/** Records under `dir` whose `Task` names `task`. */
const taskRecords = (root: string, dir: string, task: string): Promise<{ members: string[]; possible: string[] }> =>
  gatherByKey(root, dir, 'Task', (h) => headerList(h, 'Task').includes(task));
/** The module of a path, for ledgers and failure modes: its first directory (a file at the root is its own module). */
export function moduleOf(path: string): string {
  const i = path.indexOf('/');
  return i < 0 ? path.replace(/\.[^.]+$/, '') : path.slice(0, i);
}

export async function orient(args: OrientArgs): Promise<Orientation> {
  const { root, role, task } = args;
  const packsText = (await readOpt(root, `${PROMPTS_DIR}/packs.md`)) ?? '';
  const packs = parsePacks(packsText);
  const statusText = await readOpt(root, `${taskDir(task)}/status.md`);
  const status = parseStatus(statusText ?? '');
  const taskText = (await readOpt(root, `${taskDir(task)}/task.md`)) ?? '';
  const taskHeader = readHeader(taskText);
  const files: PackFile[] = [];
  const missing: { selector: string; note: string }[] = [];
  const seen = new Set<string>();
  const add = async (selector: string, rel: string, text?: string): Promise<void> => {
    if (seen.has(rel)) return;
    let body = text;
    if (body === undefined) {
      const r = await readContained(root, rel);
      if (r.kind === 'outside') { missing.push({ selector, note: `${rel} resolves outside the repository — not delivered` }); return; }
      if (r.kind === 'missing') { missing.push({ selector, note: `${rel} not found` }); return; }
      body = r.text;
    }
    seen.add(rel);
    files.push({ path: rel, bytes: Buffer.byteLength(body), selector, text: body, sha256: createHash('sha256').update(body).digest('hex') });
  };
  /** Each named path is delivered or reported on its own; an empty list is reported with the selector's reason. */
  const addAll = async (selector: string, rels: readonly string[], noteWhenNone: string): Promise<void> => {
    if (rels.length === 0) { missing.push({ selector, note: noteWhenNone }); return; }
    for (const rel of rels) await add(selector, rel);
  };
  /** A record the selector could gather but whose selecting key cannot be read: reported, not delivered (LLR-021). */
  const addPossible = (selector: string, key: string, rels: readonly string[]): void => {
    for (const rel of rels) missing.push({ selector, note: `${rel} gives no readable ${key}; it may belong in this pack — not delivered (→ bookkeeper)` });
  };
  // every pack
  await addAll('entry', ['AGENTS.md'], 'no AGENTS.md at the root');
  await addAll('rules', [`${PROMPTS_DIR}/system.md`], 'no process/prompts/system.md');
  await addAll('role', [`${PROMPTS_DIR}/roles/${role}.md`], `no prompt for role ${role}`);
  const level: Level = status.level ?? 'C';
  const scope = headerList(taskHeader, 'Files');
  for (const word of packWords(packs, role, level, args.purpose)) {
    switch (word) {
      case 'PROCESS.md': await addAll(word, ['process/PROCESS.md'], 'no process/PROCESS.md'); break;
      case 'task': await addAll(word, [`${taskDir(task)}/task.md`, `${taskDir(task)}/status.md`], `no task record under ${taskDir(task)}`); break;
      case 'llrs': { const g = await taskRecords(root, `${OUTPUT_DIR}/llr`, task); await addAll(word, g.members, 'no LLR names this task'); addPossible(word, 'Task', g.possible); break; }
      case 'design': { const g = await taskRecords(root, `${OUTPUT_DIR}/design`, task); await addAll(word, g.members.slice(-1), 'no design note names this task'); addPossible(word, 'Task', g.possible); break; }
      case 'hlrs': {
        const ids = headerList(taskHeader, 'HLR');
        const names = await listDir(root, `${INPUT_DIR}/hlr`);
        if (ids.length === 0) { missing.push({ selector: word, note: 'task.md names no HLR' }); break; }
        for (const id of ids) {
          const rels = names.filter((n) => n.startsWith(id) && n.endsWith('.md')).map((n) => `${INPUT_DIR}/hlr/${n}`);
          await addAll(word, rels, `no file under ${INPUT_DIR}/hlr for ${id}`);
        }
        break;
      }
      case 'report': await addAll(word, [`${taskDir(task)}/build-progress.md`], "no builder report (build-progress.md) yet"); break;
      case 'diff': {
        // The basis is the task's start commit (LLR-016): the diff holds the task's whole change, committed or not.
        const start = await resolveStartCommit(root, statusText ?? '');
        if (start.kind === 'unreadable') { missing.push({ selector: word, note: startCommitNotACommit(start.value) }); break; }
        const basis = start.kind === 'commit' ? start.id : 'HEAD';
        if (start.kind === 'none' && start.blank) missing.push({ selector: word, note: `${BLANK_START_COMMIT}: the diff is taken against HEAD` });
        const against = start.kind === 'commit' ? `the start commit ${start.id}` : 'HEAD';
        // LLR-046: both halves hold only the paths in the task's Files, by the candidate's one rule (inFilesScope). With
        // no path in Files the diff is the whole repository's, as before T-035, and the notice says so.
        const scoped = scope.length > 0;
        if (!scoped) missing.push({ selector: word, note: `task.md gives no path in Files: the diff holds the whole repository's changes since ${against}` });
        // What a reviewer never receives (PROCESS.md §3): session summaries, local state, and the tasks' status.md
        // files — the tools rewrite those after every run (conversation ids, owner), they are never part of a
        // candidate, and in the diff they would make every run's pack new. A pack that needs one delivers it itself.
        const exclusions = [...REVIEWER_EXCLUDED_DIRS.map((d) => `:(exclude)${d}`), `:(exclude,glob)${TASKS_DIR}/*/status.md`];
        const listed = ['.', ...exclusions];
        let text: string | undefined;
        try {
          const tracked = scoped ? await trackedDiffInFiles(root, basis, scope, listed) : await gitDiff(root, ['--no-color', '--no-ext-diff', basis, '--', ...listed]);
          const { stdout: untracked } = await execFileAsync('git', ['-C', root, 'ls-files', '-z', '--others', '--exclude-standard']);
          const extra: string[] = [];
          // DDD-004 D-2 as corrected (B-T-035-1): the untracked half leaves out the same files as the tracked half.
          for (const p of untracked.split('\0').filter((p) => p && !REVIEWER_EXCLUDED.test(p) && !TASK_STATUS_FILE.test(p) && (!scoped || inFilesScope(p, scope)))) {
            const body = await readOpt(root, p); if (body !== undefined) extra.push(`--- untracked ${p}\n${body}`);
          }
          text = tracked + extra.join('\n');
        } catch (cause) { missing.push({ selector: word, note: `git diff failed: ${cause instanceof Error ? cause.message.split('\n')[0] : String(cause)}` }); break; }
        if (text.trim() === '') { missing.push({ selector: word, note: scoped ? `no change in the task's Files since ${against} — no candidate` : `the working tree equals ${against} — no candidate` }); break; }
        // LLR-047: the item names the change and the two commands that print it; the text above is read only for the
        // empty decision and the digest, which keeps run-role's "same request" comparison moving with the change (P-3).
        // The change is not empty, so some Files path inside the repository selected it: never exclusions alone.
        const leftOut = scope.filter(leftOutOfCommands);
        for (const p of leftOut) missing.push({ selector: word, note: `Files path ${p} lies outside the repository: left out of the commands` });
        const pathspecs = scoped ? [...scope.filter((p) => !leftOutOfCommands(p)).map((p) => `:(literal)${p}`), ...exclusions] : listed;
        const basisFact = start.kind === 'commit' ? { id: start.id, words: "the task's start commit" } : { id: 'HEAD', words: 'no start commit recorded' };
        const digest = createHash('sha256').update(text).digest('hex');
        await add(word, scoped
          ? `(the commands that print the task's change since ${against} in the task's Files; the change itself is not in this pack)`
          : `(the commands that print the whole repository's change since ${against}; the change itself is not in this pack)`,
        diffCommandsText(basisFact, scoped ? scope.join(' ') : 'none (task.md gives no path in Files: the whole repository)', pathspecs, digest));
        break;
      }
      case 'impact': {
        // LLR-044: delivered only when it names the current candidate; a matching Candidate is necessary, not proof
        // that the file is current, so a delivered file carries a note saying when it is recomputed.
        const rel = impactFileOf(task);
        const r = await readContained(root, rel);
        if (r.kind === 'outside') { missing.push({ selector: word, note: `${rel} resolves outside the repository — not delivered` }); break; }
        if (r.kind === 'missing') {
          // R-T-025-1, change 2: only a confirmed absence is "not found"; a file that cannot be read is said so.
          const why = await lstat(resolve(root, rel)).then(() => 'exists', (cause: { code?: unknown; message?: unknown }) => (['ENOENT', 'ENOTDIR'].includes(String(cause.code)) ? undefined : String(cause.message ?? cause).split('\n')[0]));
          missing.push({ selector: word, note: why === undefined
            ? `${rel} not found — \`asdlc impact --task ${task}\` writes it (run-role writes it when it launches a reviewer)`
            : `${rel} could not be read (${why === 'exists' ? 'it exists but cannot be read' : why}) — not delivered` });
          break;
        }
        const filesKnown = headerValue(taskHeader, 'Files') !== undefined;
        const current = await currentCandidateOfTask(root, task, filesKnown ? scope : undefined).catch((cause: unknown) => ({ kind: 'failed' as const, reason: cause instanceof Error ? cause.message.split('\n')[0] ?? '' : String(cause) }));
        if (current.kind !== 'known') { missing.push({ selector: word, note: `the current candidate is unknown (${current.reason}) — whether ${rel} is current cannot be told; not delivered` }); break; }
        const named = readImpactFile(r.text).candidate;
        if (named === undefined) { missing.push({ selector: word, note: `${rel} gives no readable Candidate — not delivered (→ \`asdlc impact --task ${task}\`)` }); break; }
        if (named !== current.candidate) { missing.push({ selector: word, note: `${rel} names candidate ${named}; the current candidate is ${current.candidate} — not delivered (stale); \`asdlc impact --task ${task}\` rewrites it` }); break; }
        await add(word, rel, r.text);
        missing.push({ selector: word, note: `${rel} is delivered as last written; it is recomputed at each reviewer launch by run-role, or by \`asdlc impact --task ${task}\`` });
        break;
      }
      case 'review': { const n = newest(await listDir(root, REVIEWS_DIR), `R-${task}-`); await addAll(word, n ? [`${REVIEWS_DIR}/${n}`] : [], 'no review record yet'); break; }
      case 'challenge': { const n = newest(await listDir(root, REVIEWS_DIR), `C-${task}-`); await addAll(word, n ? [`${REVIEWS_DIR}/${n}`] : [], 'no challenge record yet'); break; }
      case 'trace': await addAll(word, [`${VERIFICATION_DIR}/trace/${task}.md`], 'no trace output yet (tools/trace, T-004)'); break;
      case 'coverage': await addAll(word, [`${VERIFICATION_DIR}/coverage/${task}/summary.md`], 'no coverage summary yet'); break;
      case 'gate': await addAll(word, [`${VERIFICATION_DIR}/gate/${task}.md`], 'no gate result yet (tools/gate, T-004)'); break;
      case 'findings': {
        const open = (h: Header): boolean => (headerValue(h, 'Status') ?? 'open').toLowerCase().startsWith('open');
        const g = await gatherByKey(root, `${OUTPUT_DIR}/findings`, 'Task', (h) => { const t = headerList(h, 'Task'); return open(h) && (t.includes(task) || t.includes('process')); }, open);
        await addAll(word, g.members, 'no open finding names this task or the process'); addPossible(word, 'Task', g.possible); break;
      }
      case 'summary': { const g = await taskRecords(root, `${OUTPUT_DIR}/sessions`, task); await addAll(word, g.members.slice(-1), 'no session summary names this task'); addPossible(word, 'Task', g.possible); break; }
      case 'ledger': await addAll(word, [...new Set(scope.map(moduleOf))].map((m) => `${OUTPUT_DIR}/ledger/${m}.md`), scope.length === 0 ? 'task.md names no Files' : 'no ledger for the touched modules'); break;
      case 'depslice': {
        // LLR-035: `asdlc depgraph --around <Files>`, run here, delivered as one generated item as `diff` is.
        if (scope.length === 0) { missing.push({ selector: word, note: 'task.md names no Files' }); break; }
        const slice = await depgraphAround(root, scope);
        if (slice.kind === 'unknown') missing.push({ selector: word, note: slice.reason ?? 'no graph could be read' }); // the unknown file list, or a root that is not the repository's
        else if (slice.touched.length === 0) missing.push({ selector: word, note: 'the files in scope name no module of the graph' });
        else await add(word, `(asdlc depgraph --around ${scope.join(' ')}: facts)`, slice.text);
        break;
      }
      case 'hints': missing.push({ selector: word, note: 'no tool puts lexmap hints into a pack yet (run-role, T-003, does not: its task record does not ask for it)' }); break;
      case 'failure-modes': await addAll(word, [...new Set(scope.map(moduleOf))].map((m) => `${INPUT_DIR}/failure-modes/${m}.md`), 'no failure-modes file for the touched modules'); break;
      case 'decisions': {
        // A decision with no readable Rules is a possible member only when its text names the task (the gate's rule).
        const g = await gatherByKey(root, `${INPUT_DIR}/decisions`, 'Rules', (h) => (headerValue(h, 'Rules') ?? '').includes(task), (_h, text) => textNamesId(text, task));
        await addAll(word, g.members, 'no decision names this task'); addPossible(word, 'Rules', g.possible); break;
      }
      case 'tests': await addAll(word, headerList(taskHeader, 'Tests'), 'task.md names no Tests'); break;
      case 'human': await addAll(word, (await listDir(root, INPUT_DIR)).filter((n) => /^human-.*\.txt$/.test(n)).map((n) => `${INPUT_DIR}/${n}`), 'no human-*.txt under process/input yet'); break;
      case 'procedure': case 'conception': case 'levels': case 'assignments': await addAll(word, [`${INPUT_DIR}/${word}.md`], `no ${INPUT_DIR}/${word}.md`); break;
      case 'transcript': {
        if (args.record) await addAll(word, [args.record], `no record at ${args.record}`);
        else if (args.run) await addAll(word, [transcriptRelPath(args.run)], `no transcript under ${TRANSCRIPTS_DIR} for run ${args.run}`);
        else missing.push({ selector: word, note: 'the bookkeeper needs --run <runId> or --record <path>' });
        break;
      }
      default: missing.push({ selector: word, note: 'selector word not in the table' });
    }
  }
  const transitions = status.state && status.level ? legalTransitions(status.state, status.level).map((t) => ({ to: t.to, exit: t.exit })) : [];
  return { files, bytes: files.reduce((n, f) => n + f.bytes, 0), missing, state: status.state ?? UNKNOWN, level: status.level ?? UNKNOWN, transitions, never: neverSees(packs, role) };
}

/** Plain text for a person (and for a role's first read). */
/**
 * Context accounting: what went into the pack, one CSV row per file (`role,task,purpose,selector,path,bytes,sha256`)
 * and a `total` row. PROCESS.md §8: `run-role` stores this block in the run record, its one place; a role's session
 * summary names that run record and does not copy the block; only the manager's own summary carries the block of its
 * pack, because a manager session has no run record. So what a role read can be grepped later. RFC 4180: a field
 * holding a comma, a quote or a line break is quoted, quotes doubled.
 */
export function csvField(s: string): string {
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function renderAccounting(args: OrientArgs, o: Orientation): string {
  const row = (fields: readonly (string | number)[]): string => fields.map((f) => csvField(String(f))).join(',');
  const head = [args.role, args.task, args.purpose ?? ''];
  const rows = o.files.map((f) => row([...head, f.selector, f.path, f.bytes, f.sha256]));
  return [row(['role', 'task', 'purpose', 'selector', 'path', 'bytes', 'sha256']), ...rows, row([...head, 'total', `${o.files.length} files`, o.bytes, ''])].join('\n') + '\n';
}

/**
 * The pack's "Not resolved" notices as `orient` prints them: a heading and one line per notice; empty when there are
 * none. `run-role` puts the same text into the role's context (task.md of T-008, disposition after R-T-008-1).
 */
export function renderNotResolved(o: Orientation): string {
  if (o.missing.length === 0) return '';
  return ['Not resolved (reported, not an error):', ...o.missing.map((m) => `  ${m.selector}: ${m.note}`)].join('\n') + '\n';
}

export function renderOrientation(args: OrientArgs, o: Orientation): string {
  const lines: string[] = [];
  lines.push(`Role ${args.role} · task ${args.task} · state ${o.state} · level ${o.level}${args.purpose ? ` · purpose ${args.purpose}` : ''}`);
  lines.push('');
  lines.push(`Pack (${o.files.length} files, ${o.bytes.toLocaleString('en-US')} bytes) — context accounting (PROCESS.md §8: run-role stores it in the run record; a manager session copies it into its own summary):`);
  lines.push('```csv');
  lines.push(renderAccounting(args, o).trimEnd());
  lines.push('```');
  const notResolved = renderNotResolved(o);
  if (notResolved !== '') { lines.push(''); lines.push(notResolved.trimEnd()); }
  lines.push('');
  lines.push(`Never in this pack: ${o.never || '—'}`);
  lines.push('');
  if (o.transitions.length) { lines.push('Legal next transitions:'); for (const t of o.transitions) lines.push(`  → ${t.to}: ${t.exit}`); }
  else lines.push(`Legal next transitions: none (state ${o.state}, level ${o.level})`);
  return lines.join('\n') + '\n';
}

/** The pack's contents, each file framed by its path and digest (what run-role delivers). */
export function renderPackContent(o: Orientation): string {
  return o.files.map((f) => `=== ${f.path} (sha256:${f.sha256})\n${f.text}${f.text.endsWith('\n') ? '' : '\n'}`).join('\n');
}

export async function fileExists(root: string, rel: string): Promise<boolean> {
  return stat(join(root, rel)).then((s) => s.isFile()).catch(() => false);
}
