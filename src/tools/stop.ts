/**
 * `stop <runId>` — the coordinating session's act of stopping one run (LLR-024). It says first what it stops (through
 * `say`, before any signal), then sends SIGTERM to the `run-role` process that holds the run lock; `run-role` stops the
 * provider through its adapter, writes the finished run record (`Outcome: cancelled`) and releases its locks. `stop`
 * waits for that release and reports the `Outcome` the record then shows: `cancelled`, or the outcome of a run that
 * ended by itself first. A run whose record already has `Ended` is sent nothing.
 *
 * Every sentence after "Stopping run …" states what `stop` read (the lock, the record) or what the signal call
 * returned; what it cannot tell is said as not known (R-T-009-2).
 *
 * It never signals a provider itself and never removes a lock. It acts only on a run lock held by `run-role <runId>`.
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { headerValue, readHeader } from '../core/record.js';
import { isPlainName, notPlainName } from '../core/layout.js';
import { findRunRecord, processIsAlive, readLock, runOfOwner, type LockOwner } from './lock.js';

export interface StopOptions {
  /** How long to wait for the run lock to be released after the signal. Default 30 s. */
  readonly waitMs?: number;
  readonly pollMs?: number;
  readonly isAlive?: (pid: number) => boolean;
  /** Sends SIGTERM to the process; a test may pass its own. */
  readonly terminate?: (pid: number) => void;
}

/**
 * The second message (the first, what is stopped, goes through `say` before the signal). `exit`: 0 the record reads
 * `cancelled`; 1 nothing was stopped, the signal could not be sent, the run ended by itself first, its outcome is not
 * recorded, or the lock is still held after the wait; 2 a bad run id.
 */
export interface StopOutcome { readonly text: string; readonly exit: 0 | 1 | 2 }

const DEFAULT_WAIT_MS = 30_000;
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export async function stopRun(root: string, runId: string, say: (text: string) => void, opts: StopOptions = {}): Promise<StopOutcome> {
  if (!isPlainName(runId)) return { text: `Nothing stopped: ${notPlainName('run id', runId)}.\n`, exit: 2 };
  const alive = opts.isAlive ?? processIsAlive;
  const record = await findRunRecord(root, runId);
  const ended = record !== undefined && headerValue(readHeader(record.text), 'Ended') !== undefined;
  const recordWords = record === undefined ? 'no run record has that name' : `its record ${record.path} ${ended ? 'has' : 'has no'} Ended line`;

  const holder = await readLock(root, runId);
  if (holder === undefined) return { text: `Nothing stopped: run ${runId} is not running (its lock is free); ${recordWords}.\n`, exit: 1 };
  if (runOfOwner(holder.owner) !== runId) {
    return { text: `Nothing stopped: lock ${runId} is held by ${holder.owner}, not by run-role ${runId}. stop acts only on the run lock of a run-role run.\n`, exit: 1 };
  }
  if (!alive(holder.pid)) {
    return { text: `Nothing stopped: the run-role process ${holder.pid} of run ${runId} is gone; ${recordWords}. The provider may still run: look for it with ps (ledger src.md, T-003 correction 2).\n`, exit: 1 };
  }
  if (ended) {
    const outcome = headerValue(readHeader(record.text), 'Outcome');
    return { text: `Nothing stopped: run ${runId} has ended: ${recordWords}, ${outcome === undefined ? 'and no readable Outcome' : `Outcome ${outcome}`}. Its lock is still held by run-role (process ${holder.pid}). Nothing was sent.\n`, exit: 1 };
  }

  say(`${whatIsStopped(runId, holder, record)}\n`);
  try {
    (opts.terminate ?? ((pid: number) => process.kill(pid, 'SIGTERM')))(holder.pid);
  } catch (cause) {
    // The process can end between the liveness check and the signal (ESRCH); the record then says how the run ended.
    const code = (cause as NodeJS.ErrnoException).code;
    const why = code === 'ESRCH' ? `process ${holder.pid} no longer exists (ESRCH)` : `the system refused it (${code ?? (cause instanceof Error ? cause.message : String(cause))})`;
    return { text: `SIGTERM was not sent: ${why}.\n${recordReport(await findRunRecord(root, runId)).lines.join('\n')}\n`, exit: 1 };
  }
  const lines: string[] = [];

  const waitMs = opts.waitMs ?? DEFAULT_WAIT_MS;
  for (const end = Date.now() + waitMs; ;) {
    const now = await readLock(root, runId);
    if (now === undefined || now.token !== holder.token) break;
    if (Date.now() >= end) {
      lines.push(`The run lock is still held by run-role (process ${holder.pid}) after ${waitMs / 1000} s. Nothing more was sent.`);
      return { text: `${lines.join('\n')}\n`, exit: 1 };
    }
    await sleep(opts.pollMs ?? 100);
  }
  const report = recordReport(await findRunRecord(root, runId));
  lines.push(...report.lines);
  return { text: `${lines.join('\n')}\n`, exit: report.cancelled ? 0 : 1 };
}

/** What the run record says of how the run ended, in words that claim no more than the record holds. */
function recordReport(record: { readonly path: string; readonly text: string } | undefined): { lines: string[]; cancelled: boolean } {
  if (record === undefined) return { lines: ['Run record: none found', 'Outcome: not known — no run record has that name.'], cancelled: false };
  const h = readHeader(record.text);
  const outcome = headerValue(h, 'Outcome');
  const lines = [`Run record: ${record.path}`];
  if (headerValue(h, 'Ended') === undefined) {
    lines.push('Outcome: not recorded — the record has no Ended line. The provider may still run: look for it with ps (ledger src.md, T-003 correction 2).');
  } else if (outcome === undefined) {
    lines.push('Outcome: not recorded — the record has an Ended line and no readable Outcome; whether the stop ended the run is not known.');
  } else if (outcome === 'cancelled') {
    lines.push('Outcome: cancelled');
  } else {
    lines.push(`Outcome: ${outcome} — the record does not read cancelled: the run ended with its own outcome before the stop reached the provider; nothing was stopped.`);
  }
  return { lines, cancelled: outcome === 'cancelled' && headerValue(h, 'Ended') !== undefined };
}

/** The paragraph `stop` prints before it sends anything (LLR-024, step 3). */
function whatIsStopped(runId: string, holder: LockOwner, record: { readonly task: string; readonly text: string } | undefined): string {
  const h = readHeader(record?.text ?? '');
  const v = (k: string): string => headerValue(h, k) ?? 'unknown';
  const past = /passed its limit of (.+?) at (\S+) and is still running/.exec(record?.text ?? '');
  return `Stopping run ${runId}: task ${record?.task ?? 'unknown'}, ${v('Role')}, ${v('Provider')} / ${v('Model')}, started ${v('Started')}`
    + `${past ? `, past its time limit of ${past[1]} since ${past[2]}` : ''}.`
    + ` Sending SIGTERM to run-role (process ${holder.pid}); it stops the provider and finishes the run record.`;
}
