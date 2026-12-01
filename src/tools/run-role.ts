/**
 * `run-role --role <r> --task <T> [--purpose p] [--run id] [--fresh] [--again]
 * [--dry-run] [--assignment <column>]` — launch exactly one role, headless,
 * through a provider adapter, with its pack (brief §12; LLR-001…LLR-008).
 *
 * The order of one call:
 *  1. read the task and its state;
 *  2. read the assignment (provider, model) for the role;
 *  3. for a reviewer or a trace/coverage verifier, take the task's current
 *     candidate: the one its newest finished builder run recorded, or the
 *     working tree's when there is none (LLR-018, LLR-017); every role works
 *     at the repository root (PROCESS.md §2: one role works in a worktree at a
 *     time);
 *  4. resolve the pack with `orient` (same code, same accounting);
 *  5. decide from the run records whether this is a run in progress, an
 *     interrupted run to repeat, a finished identical run, or a new run;
 *  6. take the run lock (and the working-tree lock for a builder), write the
 *     task's start commit at its first builder run (LLR-015), write the launch
 *     form of the run record, call the provider once;
 *  7. store the evidence: the candidate (builder), the role's record
 *     (read-only roles), conversation ids, the finished record.
 *
 * The run's time limit (LLR-022) is a point to check progress, not a kill: the adapter gets no deadline; past the
 * limit the launch form of the record carries a notice (LLR-023). A stop request ends the call `cancelled` (LLR-024).
 *
 * It never launches a second role and never changes a task's `State`.
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { ClockPort } from '../application/ports/clock.js';
import type { ProviderRunnerPort, RunRequest, RunResult } from '../application/ports/provider-runner.js';
import { readActivityEvents } from '../adapters/activity/ndjson-log.js';
import { FALLBACK_TIME_LIMIT_MINUTES, readTimeLimit, resolveAssignment, type Assignment } from '../core/assignments.js';
import { impactFileOf } from '../core/impact.js';
import { parsePacks, packWords } from '../core/packs.js';
import { INPUT_DIR, OUTPUT_DIR, PROMPTS_DIR, REVIEWS_DIR, activityRelPath, fileSafe, isPlainName, notPlainName, taskDir, transcriptRelPath } from '../core/layout.js';
import { headerList, headerValue, readHeader } from '../core/record.js';
import { accountingInputs, accountingOf, accountingPurpose, builderSliceRows, newestRunNumber, pastLimitEndLine, pastLimitNotice, renderRunRecord, runId as makeRunId, runRecordRelPath, RunStatus, timeLimitLine, type RecentActivity, type RunEnd, type RunLaunch, type TimeLimitSource } from '../core/run-record.js';
import { parseStatus, START_COMMIT_KEY, withStatusLine, type Purpose, type Role } from '../core/task.js';
import { sourceName } from '../core/candidate.js';
import { BLANK_START_COMMIT, candidateOfTask, currentCandidateOfTask, headCommit } from './candidate.js';
import { writeImpact } from './impact.js';
import { releaseLock, renewLock, takeLock, type TakeResult } from './lock.js';
import { newest, orient, renderAccounting, renderNotResolved, renderPackContent } from './orient.js';

export interface RunRoleArgs {
  readonly root: string;
  readonly role: Role;
  readonly task: string;
  readonly purpose?: Purpose;
  /** Bookkeeper only: the run whose transcript it summarizes. */
  readonly run?: string;
  readonly fresh?: boolean;
  readonly again?: boolean;
  readonly dryRun?: boolean;
  /** A word of the heading of the assignments.md column to use; the `Default` column without it. */
  readonly assignment?: string;
}

export interface RunRoleDeps {
  /** Adapters by the provider name assignments.md uses. The composition root builds them; a test passes a fake. */
  readonly providers: Readonly<Record<string, ProviderRunnerPort>>;
  readonly clock: ClockPort;
  /** Length of the run lock and the working-tree lock; they are renewed at a third of it while the provider runs. */
  readonly leaseMs?: number;
  /** The run's time limit, in place of the one assignments.md gives (LLR-022); a test passes its own. */
  readonly timeLimitMs?: number;
  /**
   * A stop request (LLR-024). The composition root aborts `signal` on SIGTERM; `running` tells it when the provider
   * call is under way (from just before the call until the finished record is written), so that SIGTERM at any other
   * time keeps its default effect. A test aborts `signal` itself.
   */
  readonly stop?: StopRequest;
  /**
   * Where a line for the coordinating session goes while the run goes on (the CLI: standard error). Today: a lock
   * renewal that failed (T-009). The same line is in the finished run record when it failed before the record was written.
   */
  readonly warn?: (line: string) => void;
}

export interface StopRequest {
  readonly signal: AbortSignal;
  readonly running?: (yes: boolean) => void;
}

export type RunRoleOutcome =
  | {
      readonly kind: 'ran';
      readonly runId: string;
      /** True when an interrupted run was repeated under its run id. */
      readonly repeated: boolean;
      readonly status: RunStatus;
      readonly runRecord: string;
      readonly conversation: string;
      readonly candidate: string | undefined;
      /** The record written from the role's final message, when the role is read-only and returned text. */
      readonly placed: string | undefined;
      readonly error: string | undefined;
      readonly notes: readonly string[];
    }
  | { readonly kind: 'not-launched'; readonly reason: string }
  | { readonly kind: 'dry-run'; readonly text: string };

/** PROCESS.md §2: these roles judge the candidate; `run-role` gives them the task's current candidate (LLR-018). */
const JUDGING_ROLES: readonly Role[] = ['reviewer', 'trace-verifier', 'coverage-verifier'];
const DEFAULT_LEASE_MS = 5 * 60 * 1000;

/** Where a read-only role's final message is written (the path its prompt names); the builder writes its own files. */
const RECORD_PREFIX: Readonly<Partial<Record<Role, string>>> = {
  reviewer: 'R-', 'req-verifier': 'V-req-', 'trace-verifier': 'V-trace-', 'coverage-verifier': 'V-cov-', challenger: 'C-', rebutter: 'B-',
};

const readOpt = (path: string): Promise<string | undefined> => readFile(path, 'utf-8').catch(() => undefined);
const listDir = (path: string): Promise<string[]> => readdir(path).then((n) => n.sort()).catch(() => []);

interface PastRun { readonly id: string; readonly text: string; readonly ended: boolean; readonly outcome: string | undefined; readonly candidate: string | undefined }

async function runsOf(root: string, task: string, role: Role): Promise<{ names: string[]; newest: PastRun | undefined }> {
  const names = await listDir(join(root, taskDir(task), 'runs'));
  const n = newestRunNumber(names, task, role);
  if (n === 0) return { names, newest: undefined };
  const id = makeRunId(task, role, n);
  const text = (await readOpt(join(root, runRecordRelPath(task, id)))) ?? '';
  const h = readHeader(text);
  return { names, newest: { id, text, ended: headerValue(h, 'Ended') !== undefined, outcome: headerValue(h, 'Outcome'), candidate: headerValue(h, 'Candidate') } };
}

/**
 * The provider of a stored conversation id: the `Provider` of the newest run record of `role` on `task` whose
 * `Conversation` line (`fresh <id>` or `continued <id>`) names it. `undefined` when no run record names it.
 */
async function providerOfConversation(root: string, task: string, role: Role, id: string): Promise<string | undefined> {
  const names = await listDir(join(root, taskDir(task), 'runs'));
  for (let n = newestRunNumber(names, task, role); n > 0; n--) {
    const h = readHeader((await readOpt(join(root, runRecordRelPath(task, makeRunId(task, role, n))))) ?? '');
    if (headerValue(h, 'Conversation')?.split(/\s+/)[1] === id) return headerValue(h, 'Provider');
  }
  return undefined;
}

const heldReason = (what: string, r: Exclude<TakeResult, { kind: 'taken' }>): string =>
  r.kind === 'held' ? `${what} is locked by ${r.owner} until ${r.expires}` : `${what} is locked by ${r.owner}; the lock is expired but its process ${r.pid} is still running`;

export async function runRole(args: RunRoleArgs, deps: RunRoleDeps): Promise<RunRoleOutcome> {
  const { root, role, task } = args;
  // Every path below is built from the task id, and the run ids and lock names from it; the bookkeeper's from --run.
  if (!isPlainName(task)) return { kind: 'not-launched', reason: notPlainName('task id', task) };
  if (args.run !== undefined && !isPlainName(args.run)) return { kind: 'not-launched', reason: notPlainName('run id', args.run) };
  const leaseMs = deps.leaseMs ?? DEFAULT_LEASE_MS;
  const statusPath = join(root, taskDir(task), 'status.md');
  const statusText = await readOpt(statusPath);
  if (statusText === undefined) return { kind: 'not-launched', reason: `no task record at ${taskDir(task)}/status.md` };
  const status = parseStatus(statusText);
  const taskHeader = readHeader((await readOpt(join(root, taskDir(task), 'task.md'))) ?? '');
  const scope = headerList(taskHeader, 'Files');
  // R-T-025-1, change 5: a missing Files line stays missing for the judging call, as gate, orient and impact read it;
  // an empty one (`Files: none`) is the empty scope.
  const judgingScope = headerValue(taskHeader, 'Files') !== undefined ? scope : undefined;
  if (role === 'manager') return { kind: 'not-launched', reason: 'the manager is the session a human starts; run-role does not launch it' };
  if (role === 'bookkeeper' && !args.run) return { kind: 'not-launched', reason: 'the bookkeeper needs --run <runId>: the run whose transcript it summarizes' };

  const assignmentsText = (await readOpt(join(root, INPUT_DIR, 'assignments.md'))) ?? '';
  const assignment = resolveAssignment(assignmentsText, role, args.assignment);
  if (assignment.kind === 'unassigned') return { kind: 'not-launched', reason: assignment.reason };
  const provider = deps.providers[assignment.provider];
  if (!provider) return { kind: 'not-launched', reason: `assignments.md names provider "${assignment.provider}" for ${role}; no adapter of that name is installed (${Object.keys(deps.providers).join(', ')})` };

  // Which run is this? (LLR-008) Decided from the run records and the run lock, nothing else. A run that did not
  // finish is settled first: if it is in progress, nothing else is done.
  const owner = (id: string): string => `run-role ${id}`;
  const held: { name: string; token: string }[] = [];
  const releaseAll = async (): Promise<void> => { for (const l of held.splice(0).reverse()) await releaseLock(root, l.name, l.token); };
  const past = await runsOf(root, task, role);
  const unfinished = past.newest && !past.newest.ended && accountingPurpose(accountingOf(past.newest.text) ?? '') === (args.purpose ?? '') ? past.newest : undefined;
  if (unfinished && !args.dryRun) {
    const l = await takeLock(root, unfinished.id, { owner: owner(unfinished.id), lengthMs: leaseMs });
    if (l.kind !== 'taken') return { kind: 'not-launched', reason: `${heldReason(`run ${unfinished.id}`, l)}. It is in progress, or it was interrupted and its lock has not expired yet` };
    held.push({ name: unfinished.id, token: l.token });
  }
  try {
    return await launch(assignment, provider);
  } finally {
    await releaseAll();
  }

  // The parameters carry the checked assignment and adapter into the function (a hoisted function does not see the checks above).
  async function launch(assignment: Extract<Assignment, { kind: 'assigned' }>, provider: ProviderRunnerPort): Promise<RunRoleOutcome> {
  // For the roles that judge it, the candidate is the task's current one (LLR-018): the newest finished builder run's,
  // or the working tree's when there is none. When the tree has moved on since that run, the role and the record are
  // told in one line, and the role is still launched: the session decides what that means.
  let judged: string | undefined;
  let recordedBy: string | undefined; // `builder run <id>` when a builder run recorded the candidate; undefined: the tree's
  let treeIsCandidate = false;
  let treeLine: string | undefined;
  let blankStart: string | undefined; // the warning when a Start commit line with an empty value is met
  if (JUDGING_ROLES.includes(role)) {
    const c = await currentCandidateOfTask(root, task, judgingScope);
    // An unreadable start commit: the reviewer's diff is not delivered (LLR-016), so no judging role is launched (LLR-017).
    if (c.unreadableStartCommit !== undefined) return { kind: 'not-launched', reason: `start commit ${c.unreadableStartCommit} is not a commit in this repository (${taskDir(task)}/status.md): the candidate is unknown, so no ${role} is launched. Correct or remove the Start commit line` };
    if (c.kind === 'unknown') return { kind: 'not-launched', reason: `${c.reason} (${taskDir(task)}/runs): the current candidate is unknown, so no ${role} is launched` };
    judged = c.candidate;
    recordedBy = c.source.kind === 'builder run' ? sourceName(c.source) : undefined;
    treeIsCandidate = c.tree?.candidate === c.candidate;
    treeLine = c.treeLine;
    if (c.tree?.blankStartCommit) blankStart = `${BLANK_START_COMMIT}: the ${c.source.kind === 'builder run' ? "working tree's candidate's" : "candidate's"} baseline is HEAD (${c.tree.baseline}). A builder run of this task fills the line.`;
  }

  // LLR-044 (correction), DDD-002 D-5: a reviewer whose pack holds the impact set gets it recomputed at every launch,
  // after the candidate and before the pack. A dry run writes no file (it is decided after the pack, so it is checked here).
  let impactLine: string | undefined;
  if (role === 'reviewer' && packWords(parsePacks((await readOpt(join(root, PROMPTS_DIR, 'packs.md'))) ?? ''), role, status.level ?? 'C', args.purpose).includes('impact')) {
    if (args.dryRun) impactLine = `Impact set: not written (dry run); a launch writes ${impactFileOf(task)}.`;
    else {
      // R-T-025-1, change 5: the new run's lock is taken before the file is written, so a request refused as locked
      // publishes nothing. An unfinished run's lock was taken before launch.
      if (!unfinished) {
        const next = makeRunId(task, role, newestRunNumber(past.names, task, role) + 1);
        const l = await takeLock(root, next, { owner: owner(next), lengthMs: leaseMs });
        if (l.kind !== 'taken') return { kind: 'not-launched', reason: `${heldReason(`run ${next}`, l)}. Another run-role call took this run id first; the impact set is not written` };
        held.push({ name: next, token: l.token });
      }
      const w = await writeImpact(root, task);
      // R-T-025-2, change 1: a reviewer is never launched on an impact set that could not be refreshed. The file left
      // there may name the current candidate and still be stale (LLR-044), and the gate would then accept the review.
      // A refreshed file whose impact set is unknown (`Items: unknown`) was published, and the reviewer is launched.
      if (w === undefined) return { kind: 'not-launched', reason: `no task record at ${taskDir(task)}/status.md: the impact set cannot be refreshed, so no reviewer is launched` };
      if (w.refused !== undefined) return { kind: 'not-launched', reason: `the impact set could not be refreshed (${w.refused}), so no reviewer is launched; ${w.path} is left as it was` };
      impactLine = `Impact set written: ${w.path} (${w.items === undefined ? 'items unknown' : `${w.items} items`}).`;
    }
  }

  const orientArgs = { root, role, task, ...(args.purpose ? { purpose: args.purpose } : {}), ...(args.run ? { run: args.run } : {}) };
  const pack = await orient(orientArgs);
  const accounting = renderAccounting(orientArgs, pack);

  let id: string;
  const repeated = unfinished !== undefined;
  if (unfinished) {
    id = unfinished.id; // interrupted: its lock was free or expired with its process gone, and is now ours
  } else if (!args.again && past.newest?.ended && past.newest.outcome === RunStatus.COMPLETED
    && accountingInputs(accountingOf(past.newest.text) ?? '') === accountingInputs(accounting)
    && (judged === undefined || past.newest.candidate === judged)) {
    // LLR-008 (correction of 2026-12-01): a builder's dependency slice is not compared; say so when it did change.
    const sliceChanged = builderSliceRows(accountingOf(past.newest.text) ?? '') !== builderSliceRows(accounting);
    return { kind: 'not-launched', reason: sliceChanged
      ? `run ${past.newest.id} already completed with the same pack apart from its dependency slice, which changed since and is not compared for a builder (the builder's own work changes it). Use --again for another run`
      : `run ${past.newest.id} already completed with the same pack${judged !== undefined ? ' and candidate' : ''}; nothing has changed since. Use --again for another run` };
  } else {
    id = makeRunId(task, role, newestRunNumber(past.names, task, role) + 1);
  }

  // Record placement for a read-only role, decided before launch so the role is told where its message goes.
  let placeAt: string | undefined;
  const prefix = RECORD_PREFIX[role];
  if (prefix !== undefined) {
    const names = await listDir(join(root, REVIEWS_DIR));
    const last = newest(names, `${prefix}${task}-`);
    placeAt = `${REVIEWS_DIR}/${prefix}${task}-${last ? Number(last.slice(`${prefix}${task}-`.length, -3)) + 1 : 1}.md`;
  } else if (role === 'bookkeeper') {
    placeAt = `${OUTPUT_DIR}/sessions/S-${fileSafe(args.run ?? '')}.md`;
  }

  // The provider conversation (LLR-003): continued within a task for the builder and the reviewer, fresh otherwise.
  // An id that a run record shows came from another provider than the one assigned now is not sent: that provider
  // would fail to resume it (task.md, correction 9 of R-T-003-1).
  const stored = args.fresh ? undefined : role === 'builder' ? status.builderConversation : role === 'reviewer' ? status.reviewerConversation : undefined;
  const storedProvider = stored === undefined ? undefined : await providerOfConversation(root, task, role, stored);
  const otherProvider = storedProvider !== undefined && storedProvider !== assignment.provider
    ? `The stored conversation ${stored} was recorded with provider ${storedProvider}; the assignment names ${assignment.provider} now, so this run starts a fresh conversation.`
    : undefined;
  const prior = otherProvider !== undefined ? undefined : stored;
  const session = provider.sessionSupport === 'explicit-id' ? (prior !== undefined ? { kind: 'resume' as const, sessionId: prior } : { kind: 'fresh' as const }) : undefined;

  const notResolved = renderNotResolved(pack);
  const context = [
    '=== task context (from run-role)',
    `Run ${id} · task ${task} · role ${role}${args.purpose ? ` · purpose ${args.purpose}` : ''}.`,
    ...(judged !== undefined ? [`Candidate: ${judged} (${recordedBy !== undefined ? `recorded by ${recordedBy}` : 'computed from the working tree at launch'})`, `Your working directory is the repository root${treeIsCandidate ? '; the working tree is the candidate' : ''}. Treat it as read-only.`] : []),
    ...(treeLine !== undefined ? [treeLine] : []),
    ...(blankStart !== undefined ? [blankStart] : []),
    ...(placeAt !== undefined ? [`Your final message is the record. The runner writes it, unchanged, to ${placeAt}; do not write that file yourself.`] : []),
    ...(role === 'builder' ? ['Your working directory is the repository root. When you end, the runner computes the candidate identity from the tree and writes it into the run record.'] : []),
    // What the pack could not resolve, as orient prints it: a headless role sees the gaps of its pack (T-008).
    ...(notResolved !== '' ? ['', notResolved.trimEnd()] : []),
  ].join('\n');
  // The time limit (LLR-022): read at each launch; it gives the adapter no deadline (LLR-023).
  const readLimit = readTimeLimit(assignmentsText);
  const limitSource: TimeLimitSource = deps.timeLimitMs !== undefined ? { kind: 'given' }
    : readLimit.kind === 'read' ? { kind: 'assignments', sentence: readLimit.sentence } : { kind: 'fallback' };
  const limitMs = deps.timeLimitMs ?? (readLimit.kind === 'read' ? readLimit.minutes : FALLBACK_TIME_LIMIT_MINUTES) * 60_000;
  const limitLine = timeLimitLine(limitMs, limitSource);

  const request: RunRequest = {
    runId: id, taskId: task, role,
    delivery: { kind: 'legacy-live-inputs', prompts: [], contextText: `${renderPackContent(pack)}\n${context}\n` },
    model: assignment.model,
    ...(assignment.effort !== undefined ? { effort: assignment.effort } : {}),
    workingDir: root,
    ...(role === 'builder' ? { mode: 'edit' as const } : role === 'bookkeeper' ? {} : { mode: 'review' as const }),
    permission: role === 'builder' ? 'write' : 'read-only',
    ...(session ? { providerSession: session } : {}),
    ...(deps.stop ? { stop: deps.stop.signal } : {}),
  };

  if (args.dryRun) {
    const prepared = await provider.prepareRunDelivery?.(request);
    const lines = [
      `Dry run: ${role} on ${task}${args.purpose ? `, purpose ${args.purpose}` : ''} — nothing is launched and no file is written.`,
      `Provider ${assignment.provider}, model ${assignment.model}${assignment.effort ? `, effort ${assignment.effort}` : ''} ("${assignment.column}" column of assignments.md).`,
      `Run id: ${id}${repeated ? ' (an unfinished run; it would be repeated)' : ''}. Conversation: ${session?.kind === 'resume' ? `continue ${session.sessionId}` : 'fresh'}.`,
      limitLine,
      ...(impactLine !== undefined ? [impactLine] : []),
      ...(judged !== undefined ? [`Candidate: ${judged} (${recordedBy !== undefined ? `recorded by ${recordedBy}` : 'the working tree now'}).`] : []),
      ...(treeLine !== undefined ? [treeLine] : []),
      ...(blankStart !== undefined ? [blankStart] : []),
      ...(otherProvider !== undefined ? [otherProvider] : []),
      prepared ? `Command (in ${prepared.invocation.cwd}):\n  ${[prepared.invocation.command, ...prepared.invocation.args].map((a) => (/^[A-Za-z0-9_./=:@+-]+$/.test(a) ? a : `'${a.replace(/'/g, `'\\''`)}'`)).join(' ')}\nStandard input: ${prepared.stdinBytes.byteLength} bytes (the pack and the task context).` : `The ${assignment.provider} adapter cannot print its command line.`,
      'Pack:', accounting.trimEnd(),
    ];
    return { kind: 'dry-run', text: `${lines.join('\n')}\n` };
  }

  // Locks: one process per run; one builder in the working tree. Both are renewed while the provider runs.
  if (!unfinished && !held.some((h) => h.name === id)) {
    const l = await takeLock(root, id, { owner: owner(id), lengthMs: leaseMs });
    if (l.kind !== 'taken') return { kind: 'not-launched', reason: `${heldReason(`run ${id}`, l)}. Another run-role call took this run id first` };
    held.push({ name: id, token: l.token });
  }
  if (role === 'builder') {
    const t = await takeLock(root, 'worktree', { owner: owner(id), lengthMs: leaseMs });
    if (t.kind !== 'taken') return { kind: 'not-launched', reason: `${heldReason('the working tree', t)}. One builder at a time` };
    held.push({ name: 'worktree', token: t.token });
  }
  // The task's start commit (LLR-015): written once, at the first builder run that is launched, before the provider is
  // called. A line with a value, readable or not, is never changed here; a line with an empty value is filled, and said.
  if (role === 'builder') {
    const current = await readOpt(statusPath);
    const read = current === undefined ? undefined : parseStatus(current);
    if (current !== undefined && read?.startCommit === undefined) {
      const head = await headCommit(root);
      await writeFile(statusPath, withStatusLine(current, START_COMMIT_KEY, head), 'utf-8');
      // An empty value is filled like an absent line (the owner's disposition of R-T-007-1), and never silently.
      if (read?.startCommitBlank) blankStart = `${BLANK_START_COMMIT}: run-role wrote ${head} (HEAD at launch) into it.`;
    }
  }
  const launch: RunLaunch = { runId: id, task, role, provider: assignment.provider, model: assignment.model, effort: assignment.effort, purpose: args.purpose, assignmentColumn: assignment.column, started: deps.clock.now(), accounting, timeLimit: limitLine, ...(impactLine !== undefined ? { impactLine } : {}) };
  const recordPath = runRecordRelPath(task, id);

  // Past the limit (LLR-023): the launch form is written again with the notice, at the limit and at each renewal after
  // it. The writes are chained, and none is made once the provider call has ended: the finished record is the last.
  let passedAt: string | undefined;
  let callEnded = false;
  let noticeWrites: Promise<void> = Promise.resolve();
  const writeNotice = (): void => {
    noticeWrites = noticeWrites.then(async () => {
      if (callEnded || passedAt === undefined) return;
      const log = join(root, activityRelPath(id));
      const activity: RecentActivity = await stat(log).then(async () => ({ kind: 'events' as const, events: await readActivityEvents(root, id) }), () => ({ kind: 'no-log' as const }));
      const notice = pastLimitNotice({ runId: id, limitMs, source: limitSource, started: launch.started, passedAt, asOf: deps.clock.now(), activity });
      if (callEnded) return;
      // Written beside the record and renamed into place: a reader, or a restart after a crash, sees one whole version
      // (the accounting block decides whether an unfinished run is repeated). The `.new` name is not a `<runId>.md`.
      const next = join(root, `${recordPath}.new`);
      await writeFile(next, renderRunRecord(launch, undefined, notice), 'utf-8');
      await rename(next, join(root, recordPath));
    }).catch(() => { /* a notice that cannot be written is tried again at the next renewal */ });
  };

  // Lock renewals (LLR-007 leases). None is started once the run is releasing its locks, and those in flight are
  // settled before the release: a renewal never meets a lock folder the release has moved. A renewal that fails while
  // the run goes on is told to the session (`warn`) and kept for the finished record.
  let releasing = false;
  const renewals = new Set<Promise<void>>();
  const renewalFailures: string[] = [];
  const renewalFailed = (name: string, why: string): void => {
    const line = `Lock renewal of ${name} failed at ${deps.clock.now()} (${why}); the run goes on. See asdlc lock status ${name}.`;
    renewalFailures.push(line);
    deps.warn?.(line);
  };
  const renewal = setInterval(() => {
    if (releasing) return;
    for (const l of held) {
      const r: Promise<void> = renewLock(root, l.name, l.token, { lengthMs: leaseMs }).then(
        (result) => { if (result !== 'done') renewalFailed(l.name, result === 'no-lock' ? 'the lock is gone' : 'the lock has another holder now'); },
        (cause: unknown) => { renewalFailed(l.name, cause instanceof Error ? cause.message : String(cause)); },
      ).finally(() => { renewals.delete(r); });
      renewals.add(r);
    }
    if (passedAt !== undefined) writeNotice();
  }, Math.max(50, Math.floor(leaseMs / 3)));
  let limitTimer: ReturnType<typeof setTimeout> | undefined;
  let stopRequestedAt: string | undefined;
  const onStop = (): void => { stopRequestedAt ??= deps.clock.now(); };
  try {
    await mkdir(dirname(join(root, recordPath)), { recursive: true });
    await writeFile(join(root, recordPath), renderRunRecord(launch), 'utf-8');

    let result: RunResult | undefined;
    let thrown: string | undefined;
    limitTimer = setTimeout(() => { passedAt = deps.clock.now(); writeNotice(); }, limitMs);
    deps.stop?.signal.addEventListener('abort', onStop, { once: true });
    deps.stop?.running?.(true);
    try { result = await provider.run(request); } catch (cause) { thrown = cause instanceof Error ? cause.message : String(cause); }
    callEnded = true;
    clearTimeout(limitTimer);
    await noticeWrites;
    const outcome: RunStatus = result?.status ?? RunStatus.FAILED;
    const notes: string[] = [];
    if (passedAt !== undefined) notes.push(pastLimitEndLine(limitMs, passedAt));
    if (outcome === RunStatus.CANCELLED && stopRequestedAt !== undefined) notes.push(`run-role received a stop request at ${stopRequestedAt} (SIGTERM; \`asdlc stop\` sends it) and stopped the provider.`);

    const transcript = transcriptRelPath(id);
    if (treeLine !== undefined) notes.push(treeLine);
    if (blankStart !== undefined) notes.push(blankStart);
    if (otherProvider !== undefined) notes.push(otherProvider);
    if (result?.logPath) notes.push(`Raw provider log: ${result.logPath}`);
    notes.push(`Condensed transcript: ${transcript} (temporary; the bookkeeper summarizes it)`);

    // Builder: the candidate identity, from the tree as it is when the run ends (LLR-004; baseline LLR-017).
    let candidate = judged;
    if (role === 'builder') {
      const c = await candidateOfTask(root, task, scope);
      if (c.kind === 'known') {
        candidate = c.candidate;
        notes.push(`The candidate's content digest covers ${c.files} files under ${scope.join(', ') || 'no Files scope'}; its baseline is ${c.basis === 'start commit' ? "the task's start commit" : 'HEAD (status.md has no Start commit line)'}.`);
      } else {
        candidate = undefined;
        notes.push(`No candidate is recorded: ${c.reason} (${taskDir(task)}/status.md).`);
      }
    }

    // A read-only role cannot write its record: its final message is the record (LLR-006). Never over an existing file.
    let placed: string | undefined;
    const message = result?.outputArtifacts[0]?.content;
    if (placeAt !== undefined && outcome === RunStatus.COMPLETED && typeof message === 'string' && message.trim() !== '') {
      await mkdir(dirname(join(root, placeAt)), { recursive: true });
      try { await writeFile(join(root, placeAt), message.endsWith('\n') ? message : `${message}\n`, { encoding: 'utf-8', flag: 'wx' }); placed = placeAt; notes.push(`The role's final message was written, unchanged, to ${placeAt}.`); }
      catch { notes.push(`The role's final message was not written: ${placeAt} already exists (a record is published once).`); }
    } else if (placeAt !== undefined) {
      notes.push('No record was written: the run did not complete or returned no text.');
    }

    const returnedId = result?.providerSessionId;
    const conversation = session?.kind === 'resume' ? `continued ${session.sessionId}` : `fresh ${returnedId ?? 'unknown'}`;
    // After a fresh run, status.md holds the id that run returned, or none: an id the run did not use is never kept.
    const key = role === 'builder' ? 'Builder conversation' : role === 'reviewer' ? 'Reviewer conversation' : undefined;
    const keep = session?.kind === 'resume' ? (returnedId ?? session.sessionId) : (returnedId ?? 'none');
    if (key !== undefined) {
      const current = await readOpt(statusPath);
      if (current !== undefined) await writeFile(statusPath, withStatusLine(current, key, keep), 'utf-8');
    }

    notes.push(...renewalFailures);
    const error = thrown ?? result?.error;
    const end: RunEnd = { ended: deps.clock.now(), outcome, conversation, candidate, error, notes };
    await writeFile(join(root, recordPath), renderRunRecord(launch, end), 'utf-8');
    return { kind: 'ran', runId: id, repeated, status: outcome, runRecord: recordPath, conversation, candidate, placed, error, notes };
  } finally {
    callEnded = true;
    releasing = true;
    if (limitTimer !== undefined) clearTimeout(limitTimer);
    clearInterval(renewal);
    await Promise.all(renewals); // settled before the outer finally releases the locks
    deps.stop?.signal.removeEventListener('abort', onStop);
    deps.stop?.running?.(false);
  }
  }
}

/** Plain text for the coordinator. */
export function renderRunRole(args: RunRoleArgs, o: RunRoleOutcome): string {
  switch (o.kind) {
    case 'dry-run': return o.text;
    case 'not-launched': return `Not launched (${args.role} on ${args.task}): ${o.reason}.\n`;
    case 'ran': return [
      `Run ${o.runId}${o.repeated ? ' (an interrupted run, repeated)' : ''}: ${o.status}${o.error ? ` — ${o.error.split('\n')[0]}` : ''}.`,
      `Run record: ${o.runRecord}`,
      `Conversation: ${o.conversation}`,
      ...(o.candidate !== undefined ? [`Candidate: ${o.candidate}`] : []),
      ...o.notes,
      args.role === 'bookkeeper' ? `Next: rerun orient for ${args.task}.` : `Next: rerun orient for ${args.task}; then run-role --role bookkeeper --task ${args.task} --run ${o.runId} for the session summary.`,
    ].join('\n') + '\n';
  }
}
