/**
 * `stop <runId>` — the coordinating session's act of stopping one run (LLR-024). It says first what it stops, then
 * sends SIGTERM to the `run-role` process that holds the run lock; `run-role` stops the provider through its adapter,
 * writes the finished run record (`Outcome: cancelled`) and releases its locks. `stop` waits for that release.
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

/** `exit`: 0 the run was stopped; 1 nothing was stopped, or the lock is still held after the wait; 2 a bad run id. */
export interface StopOutcome { readonly text: string; readonly exit: 0 | 1 | 2 }

const DEFAULT_WAIT_MS = 30_000;
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export async function stopRun(root: string, runId: string, opts: StopOptions = {}): Promise<StopOutcome> {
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

  const lines = [whatIsStopped(runId, holder, record)];
  (opts.terminate ?? ((pid: number) => process.kill(pid, 'SIGTERM')))(holder.pid);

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
  const after = await findRunRecord(root, runId);
  const outcome = after === undefined ? 'unknown' : headerValue(readHeader(after.text), 'Outcome') ?? 'unknown';
  lines.push(`Run record: ${after?.path ?? 'none found'}`, `Outcome: ${outcome}`);
  return { text: `${lines.join('\n')}\n`, exit: 0 };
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
