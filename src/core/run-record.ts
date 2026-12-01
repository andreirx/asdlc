/**
 * The run record (PROCESS.md §2, §8; LLR-002): one Markdown file per provider
 * run under the task's `runs/` directory, written by `run-role`. It is written
 * twice: the launch form before the provider is called (no `Ended` line — the
 * only mark of a run that did not finish), and the finished form when the
 * provider returns. Both carry the pack's context accounting in a `csv` fence.
 *
 * @module core
 * @maturity PROTOTYPE
 */

import type { ActivityEvent } from './activity.js';
import { TASKS_DIR, activityRelPath, fileSafe } from './layout.js';

/**
 * Run execution status.
 */
export const RunStatus = {
  COMPLETED: 'completed',
  FAILED: 'failed',
  TIMEOUT: 'timeout',
  CANCELLED: 'cancelled',
} as const;

export type RunStatus = (typeof RunStatus)[keyof typeof RunStatus];

/**
 * Provider identifier.
 *
 * This is the adapter/provider name (e.g., "claude", "codex"),
 * not the model name.
 */
export type ProviderId = string;

/**
 * Prompt reference as a provider adapter receives it.
 */
export interface PromptRef {
  /** Path to prompt file relative to repository root */
  readonly path: string;

  /** Content digest in format "sha256:<hex>" */
  readonly digest: string;
}

/**
 * Output artifact from a run: the role's final message as the adapter extracted it.
 */
export interface RunOutputArtifact {
  /** Suggested path for the artifact */
  readonly suggestedPath: string;

  /** Artifact type */
  readonly type: string;

  /** Content (string or structured object) */
  readonly content: string | Record<string, unknown>;
}

/** `<T>-<role>-<n>`: the name carries the task, the role and the order of the run. */
export function runId(task: string, role: string, n: number): string {
  return `${task}-${role}-${n}`;
}

/** The highest n among `<T>-<role>-<n>.md` names, 0 when there is none. */
export function newestRunNumber(names: readonly string[], task: string, role: string): number {
  const prefix = `${task}-${role}-`;
  let best = 0;
  for (const name of names) {
    if (!name.startsWith(prefix) || !name.endsWith('.md')) continue;
    const n = Number(name.slice(prefix.length, -3));
    if (Number.isInteger(n) && n > best) best = n;
  }
  return best;
}

export function runRecordRelPath(task: string, id: string): string {
  return `${TASKS_DIR}/${task}/runs/${fileSafe(id)}.md`;
}

export interface RunLaunch {
  readonly runId: string;
  readonly task: string;
  readonly role: string;
  readonly provider: ProviderId;
  readonly model: string;
  readonly effort: string | undefined;
  readonly purpose: string | undefined;
  /** The heading of the assignments.md column the provider and model came from. */
  readonly assignmentColumn: string;
  readonly started: string;
  /** `orient --accounting` output for this run's pack, verbatim. */
  readonly accounting: string;
  /** The prose line that states the run's time limit and its source (LLR-022); `timeLimitLine` makes it. */
  readonly timeLimit?: string;
  /** The line saying the impact set was written for this run (LLR-044); reviewer launches whose pack holds it. */
  readonly impactLine?: string;
}

export interface RunEnd {
  readonly ended: string;
  readonly outcome: RunStatus;
  /** `fresh <id>`, `fresh unknown` or `continued <id>` (LLR-003). */
  readonly conversation: string;
  readonly candidate: string | undefined;
  readonly error: string | undefined;
  /** Prose lines for the reader: where the log, the transcript and the placed record are, what else was seen. */
  readonly notes: readonly string[];
}

/**
 * The launch form when `end` is absent, the finished form otherwise. `pastLimit` is the paragraph of a run past its
 * time limit (`pastLimitNotice`, LLR-023); only the launch form carries it.
 */
export function renderRunRecord(launch: RunLaunch, end?: RunEnd, pastLimit?: string): string {
  const head = [`Role: ${launch.role}`, `Provider: ${launch.provider}`, `Model: ${launch.model}`, `Started: ${launch.started}`];
  if (end) {
    head.push(`Ended: ${end.ended}`, `Outcome: ${end.outcome}`, `Conversation: ${end.conversation}`);
    if (end.candidate !== undefined) head.push(`Candidate: ${end.candidate}`);
  }
  const body = [
    `# Run ${launch.runId}`,
    '',
    `Task ${launch.task}, role ${launch.role}${launch.purpose ? `, purpose ${launch.purpose}` : ''}. Provider and model from the "${launch.assignmentColumn}" column of process/input/assignments.md${launch.effort ? `, effort ${launch.effort}` : ''}.`,
    end
      ? `The provider call ended: ${end.outcome}${end.error ? ` — ${end.error.split('\n')[0]}` : ''}.`
      : 'The provider call has not ended: this is the launch form of the record. If no run is in progress, the run was interrupted; the same run-role command repeats it.',
    ...(launch.timeLimit !== undefined ? [launch.timeLimit] : []),
    ...(launch.impactLine !== undefined ? [launch.impactLine] : []),
    ...(!end && pastLimit !== undefined ? ['', pastLimit.trimEnd()] : []),
    ...(end ? end.notes : []),
    '',
    'Context accounting (what the role was given):',
    '',
    '```csv',
    launch.accounting.trimEnd(),
    '```',
  ];
  return `${head.join('\n')}\n\n${body.join('\n')}\n`;
}

/** The accounting block of a run record: the text inside its first `csv` fence, or `undefined`. */
export function accountingOf(recordText: string): string | undefined {
  const m = /^```csv\n([\s\S]*?)\n```$/m.exec(recordText);
  return m ? `${m[1]}\n` : undefined;
}

/**
 * What identifies a run's inputs for "is this the same request" (LLR-008): the accounting rows without the row of
 * the task's `status.md` (tools rewrite that file after every run), without the total row (it sums that row in), and,
 * for a builder only, without the `depslice` row: the dependency slice is computed from the source tree, which the
 * builder's own run changes, and the source tree is not part of a builder's "same request" (LLR-008, correction of
 * 2026-12-01). For every other role the `depslice` row, when a pack holds one, is compared like any row.
 */
export function accountingInputs(accounting: string): string {
  return accounting.split('\n').filter((row) => row !== '' && !/,total,/.test(row) && !/\/status\.md,\d+,[0-9a-f]{64}$/.test(row)
    && !isBuilderSliceRow(row)).join('\n');
}

/** A `depslice` row of a builder's accounting (`builder,<task>,<purpose>,depslice,…`). */
function isBuilderSliceRow(row: string): boolean {
  return /^builder,[^,]*,[^,]*,depslice,/.test(row);
}

/** The builder's `depslice` rows: what `accountingInputs` leaves out, so a caller can say whether it differed. */
export function builderSliceRows(accounting: string): string {
  return accounting.split('\n').filter(isBuilderSliceRow).join('\n');
}

/** The purpose column of an accounting block (`role,task,purpose,…`); `''` when the run had none. */
export function accountingPurpose(accounting: string): string {
  return accounting.split('\n')[1]?.split(',')[2] ?? '';
}

/** A time limit as a reader says it: whole minutes as `30 min`, anything else (a test's limit) in ms. */
export function limitText(ms: number): string {
  return ms % 60_000 === 0 ? `${ms / 60_000} min` : `${ms} ms`;
}

/** Where a run's time limit came from (LLR-022). */
export type TimeLimitSource =
  | { readonly kind: 'assignments'; readonly sentence: string }
  | { readonly kind: 'fallback' }
  | { readonly kind: 'given' };

/** The prose line of the record that states the limit and its source (LLR-022). */
export function timeLimitLine(ms: number, source: TimeLimitSource): string {
  switch (source.kind) {
    case 'assignments': return `Time limit: ${limitText(ms)}, from the Timeouts sentence of process/input/assignments.md.`;
    case 'fallback': return `assignments.md gives no readable time limit; ${limitText(ms)} (PROCESS.md §11) is used.`;
    case 'given': return `Time limit: ${limitText(ms)}, given by the caller of run-role (not read from assignments.md).`;
  }
}

/** How many activity events the past-limit paragraph shows (LLR-023). */
export const NOTICE_EVENTS = 5;
const NOTICE_LINE_MAX = 160;

/**
 * One event as a line of the notice: `- HH:MM:SS kind what`. Line breaks become spaces and the line is cut at 160
 * characters, so no line of the notice can open a fence of its own (`accountingOf` reads the first `csv` fence).
 */
export function activityLine(e: ActivityEvent): string {
  const at = Date.parse(e.at);
  const time = Number.isNaN(at) ? e.at : new Date(at).toISOString().slice(11, 19);
  const what = e.path ?? e.command ?? e.pattern ?? e.tool ?? e.text?.split('\n').find((l) => l.trim() !== '') ?? e.detail ?? '';
  const line = `- ${time} ${e.kind} ${what}`.replace(/\s*[\r\n]+\s*/g, ' ').trimEnd();
  return line.length > NOTICE_LINE_MAX ? `${line.slice(0, NOTICE_LINE_MAX - 1)}…` : line;
}

/** What the notice says the run did last: its events, or why there are none. */
export type RecentActivity =
  | { readonly kind: 'events'; readonly events: readonly ActivityEvent[] }
  | { readonly kind: 'no-log' };

export interface PastLimitFacts {
  readonly runId: string;
  readonly limitMs: number;
  readonly source: TimeLimitSource;
  readonly started: string;
  /** When the limit was passed. */
  readonly passedAt: string;
  /** When the activity was read. */
  readonly asOf: string;
  readonly activity: RecentActivity;
}

/** First line of the paragraph; `pastLimitNoticeOf` finds the paragraph by it. */
const NOTICE_HEAD = 'Past its time limit:';
const NOTICE_TAIL = 'To stop it: asdlc stop ';

/** The paragraph of a run past its time limit (LLR-023): the limit, since when, what it did last, how to stop it. */
export function pastLimitNotice(f: PastLimitFacts): string {
  const why = f.source.kind === 'assignments'
    ? ` The owner's sentence: "${f.source.sentence}"`
    : ` ${timeLimitLine(f.limitMs, f.source)}`;
  const lines = [`${NOTICE_HEAD} this run passed its limit of ${limitText(f.limitMs)} at ${f.passedAt} and is still running. It was not stopped.${why}`];
  const log = activityRelPath(f.runId);
  if (f.activity.kind === 'no-log') {
    lines.push(`No activity log at ${log}.`);
  } else {
    const newest = f.activity.events.filter((e) => e.kind !== 'run-start').slice(-NOTICE_EVENTS).reverse();
    if (newest.length === 0) lines.push(`No activity recorded since the run started at ${f.started} (this provider writes no events, or it has printed nothing).`);
    else lines.push(`Newest activity (as of ${f.asOf}, from ${log}):`, ...newest.map(activityLine));
  }
  lines.push(`${NOTICE_TAIL}${f.runId}`);
  return `${lines.join('\n')}\n`;
}

/** The line the finished record keeps of a run that passed its limit (LLR-023). */
export function pastLimitEndLine(limitMs: number, passedAt: string): string {
  return `This run passed its time limit of ${limitText(limitMs)} at ${passedAt}; it was not stopped.`;
}

/** The past-limit paragraph of a record, as the record holds it; `undefined` when it has none. */
export function pastLimitNoticeOf(recordText: string): string | undefined {
  const lines = recordText.split('\n');
  const from = lines.findIndex((l) => l.startsWith(NOTICE_HEAD));
  if (from < 0) return undefined;
  const to = lines.findIndex((l, i) => i > from && l.startsWith(NOTICE_TAIL));
  return to < 0 ? undefined : `${lines.slice(from, to + 1).join('\n')}\n`;
}
