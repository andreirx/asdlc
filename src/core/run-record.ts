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

import { TASKS_DIR, fileSafe } from './layout.js';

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

/** The launch form when `end` is absent, the finished form otherwise. */
export function renderRunRecord(launch: RunLaunch, end?: RunEnd): string {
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
 * the task's `status.md` (tools rewrite that file after every run) and without the total row (it sums that row in).
 */
export function accountingInputs(accounting: string): string {
  return accounting.split('\n').filter((row) => row !== '' && !/,total,/.test(row) && !/\/status\.md,\d+,[0-9a-f]{64}$/.test(row)).join('\n');
}

/** The purpose column of an accounting block (`role,task,purpose,…`); `''` when the run had none. */
export function accountingPurpose(accounting: string): string {
  return accounting.split('\n')[1]?.split(',')[2] ?? '';
}
