#!/usr/bin/env node
/**
 * `asdlc <tool> …` — the one command; each tool is one of PROCESS.md §12.
 * Plain-text output; exit 0 on a format problem, always (§2). Exit 2 only when
 * the command line itself cannot be read.
 *
 * @module cli
 * @maturity PROTOTYPE
 */

import { join, resolve } from 'node:path';
import { SystemClock } from '../adapters/clock/index.js';
import { FilesystemArtifactStore } from '../adapters/filesystem/index.js';
import { AntigravityAdapter } from '../adapters/providers/antigravity/index.js';
import { ClaudeAdapter } from '../adapters/providers/claude-code/index.js';
import { CodexAdapter } from '../adapters/providers/codex/index.js';
import { CopilotAdapter } from '../adapters/providers/copilot/index.js';
import type { ProviderRunnerPort } from '../application/ports/provider-runner.js';
import { LOGS_DIR } from '../core/layout.js';
import { pastLimitNoticeOfLock, readLock, releaseLock, renderHolder, renderLockStatus, renderTake, renewLock, takeLock } from '../tools/lock.js';
import { stopRun } from '../tools/stop.js';
import { renderRunRole, runRole } from '../tools/run-role.js';
import { runGate, runTrace } from '../tools/gate.js';
import { runLevel } from '../tools/level.js';
import { depgraph, depgraphAround } from '../tools/depgraph.js';
import { runImpact } from '../tools/impact.js';
import { doctor, init, renderDoctor, renderInit } from '../tools/init.js';
import { orient, renderAccounting, renderOrientation, renderPackContent } from '../tools/orient.js';
import { parsePurpose, parseRole, PURPOSES, ROLES } from '../core/task.js';

const USAGE = `Usage:
  asdlc init <target> [--force]                     install the template; record prompt digests in process/VERSION
  asdlc doctor [<target>]                           is the target ready? (reports; never fails)
  asdlc orient --role <r> --task <T-###> [--purpose <p>] [--run <id>] [--record <path>] [--content | --accounting] [--root <dir>]
  asdlc run-role --role <r> --task <T-###> [--purpose <p>] [--run <id>] [--fresh] [--again] [--dry-run] [--assignment <column word>] [--root <dir>]
        launches that one role through the provider assignments.md names; --run names the run a bookkeeper summarizes;
        --fresh starts a new provider conversation; --again asks for another run when nothing changed; --dry-run prints the command.
        ASDLC_RUN_LEASE_SECONDS sets the length of the run and working-tree locks (default 300; renewed while the role runs).
        The time limit is the Timeouts sentence of process/input/assignments.md (20 min when it cannot be read). A run past it
        is not stopped: its run record and "lock status <runId>" say so, with its newest activity.
  asdlc stop <runId> [--root <dir>]                 stops one run: says what it stops, sends SIGTERM to its run-role, which
        stops the provider and records Outcome: cancelled. Exit 0 cancelled; 1 nothing stopped, the run ended
        by itself first, or still held after 30 s.
  asdlc lock take <name> --owner <who> [--hours <n>] | renew <name> --token <t> [--hours <n>] | release <name> --token <t> | status <name>   [--root <dir>]
        <name> is a task id, "worktree" or a run id
  asdlc gate --task <T-###> [--enforce] [--root <dir>]
        evaluates the task against its level; prints and writes process/verification/gate/<T>.md; never moves the task.
        Exit 0; with --enforce, 1 when a finding is not waived. A format problem is "unknown", never a failure.
  asdlc trace --task <T-###> [--root <dir>]          task → test at C; HLR → LLR → code → test and derived items at B and A;
        writes process/verification/trace/<T>.md
  asdlc impact --task <T-###> [--root <dir>]         the reviewer's impact set (facts, then lexmap hints); writes
        process/verification/trace/<T>-impact.md and prints it. Exit 0; 2 for a bad task id or no task record.
  asdlc level --task <T-###> [--root <dir>]          proposes the task's level from levels.md, failure modes and dependency reach,
        with its reasons, against the recorded Level and the lowering decisions. Writes nothing; exit 0.
  asdlc depgraph [--around <path>…] [--root <dir>]  module dependencies and reach of the TypeScript/JavaScript sources, as facts;
        --around: the modules of the given paths and their direct dependents. Writes nothing; exit 0.
        roles: ${ROLES.join(' ')}
        purposes: ${PURPOSES.join(' ')}
`;

/**
 * The composition root for providers: the one place the concrete adapters are built. The key is the provider name
 * assignments.md uses. Raw logs go to process/.local/logs; no shared instruction file is passed, because the shared
 * rules (process/prompts/system.md) are in every pack.
 */
function providers(root: string): Record<string, ProviderRunnerPort> {
  const store = new FilesystemArtifactStore();
  const clock = new SystemClock();
  const config = { logsDir: join(root, LOGS_DIR), promptRoot: root };
  return { claude: new ClaudeAdapter(config, store, clock), codex: new CodexAdapter(config, store, clock), antigravity: new AntigravityAdapter(config, store, clock), copilot: new CopilotAdapter(config, store, clock) };
}

function flag(argv: string[], name: string): string | undefined {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
}

async function main(argv: string[]): Promise<number> {
  const [cmd, ...rest] = argv;
  const root = resolve(flag(rest, '--root') ?? '.');
  switch (cmd) {
    case 'init': {
      const target = rest.find((a) => !a.startsWith('--'));
      if (!target) { process.stderr.write(USAGE); return 2; }
      const r = await init(resolve(target), { force: rest.includes('--force') });
      process.stdout.write(renderInit(resolve(target), r));
      return 0;
    }
    case 'doctor': {
      const target = resolve(rest.find((a) => !a.startsWith('--')) ?? '.');
      process.stdout.write(renderDoctor(target, await doctor(target)));
      return 0;
    }
    case 'orient': {
      const role = parseRole(flag(rest, '--role')); const task = flag(rest, '--task');
      if (!role || !task) { process.stderr.write(USAGE); return 2; }
      const purpose = parsePurpose(flag(rest, '--purpose'));
      const run = flag(rest, '--run'); const record = flag(rest, '--record');
      const args = { root, role, task, ...(purpose ? { purpose } : {}), ...(run ? { run } : {}), ...(record ? { record } : {}) };
      const o = await orient(args);
      process.stdout.write(rest.includes('--content') ? renderPackContent(o) : rest.includes('--accounting') ? renderAccounting(args, o) : renderOrientation(args, o));
      return 0;
    }
    case 'run-role': {
      const role = parseRole(flag(rest, '--role')); const task = flag(rest, '--task');
      if (!role || !task) { process.stderr.write(USAGE); return 2; }
      const purpose = parsePurpose(flag(rest, '--purpose'));
      const run = flag(rest, '--run'); const assignment = flag(rest, '--assignment');
      const lease = Number(process.env['ASDLC_RUN_LEASE_SECONDS']);
      const args = { root, role, task, ...(purpose ? { purpose } : {}), ...(run ? { run } : {}), ...(assignment ? { assignment } : {}), fresh: rest.includes('--fresh'), again: rest.includes('--again'), dryRun: rest.includes('--dry-run') };
      // LLR-024: while the provider call runs, SIGTERM is a stop request; at any other time it keeps its default effect.
      const stop = new AbortController();
      let providerRunning = false;
      const onTerm = (): void => { if (providerRunning) stop.abort(); else process.exit(143); };
      process.on('SIGTERM', onTerm);
      const outcome = await runRole(args, {
        providers: providers(root), clock: new SystemClock(), ...(lease > 0 ? { leaseMs: lease * 1000 } : {}),
        stop: { signal: stop.signal, running: (yes) => { providerRunning = yes; } },
        warn: (line) => { process.stderr.write(`${line}\n`); },
      }).finally(() => { process.off('SIGTERM', onTerm); });
      process.stdout.write(renderRunRole(args, outcome));
      return 0;
    }
    case 'lock': {
      const [action, name] = rest;
      const hours = Number(flag(rest, '--hours'));
      const length = hours > 0 ? { lengthMs: hours * 3_600_000 } : {};
      const owner = flag(rest, '--owner'); const token = flag(rest, '--token');
      if (!name || name.startsWith('--')) { process.stderr.write(USAGE); return 2; }
      if (action === 'take' && owner) process.stdout.write(renderTake(name, await takeLock(root, name, { owner, ...length })));
      else if (action === 'renew' && token) process.stdout.write(renderHolder(name, 'renew', await renewLock(root, name, token, length)));
      else if (action === 'release' && token) process.stdout.write(renderHolder(name, 'release', await releaseLock(root, name, token)));
      else if (action === 'status') { const o = await readLock(root, name); process.stdout.write(renderLockStatus(name, o, Date.now(), await pastLimitNoticeOfLock(root, o))); }
      else { process.stderr.write(USAGE); return 2; }
      return 0;
    }
    case 'stop': {
      const [runId] = rest;
      if (!runId || runId.startsWith('--')) { process.stderr.write(USAGE); return 2; }
      // LLR-024: what is stopped is printed before the signal; the result follows as a second message.
      const o = await stopRun(root, runId, (text) => { process.stdout.write(text); });
      (o.exit === 2 ? process.stderr : process.stdout).write(o.text);
      return o.exit;
    }
    case 'gate':
    case 'trace': {
      const task = flag(rest, '--task');
      if (!task) { process.stderr.write(USAGE); return 2; }
      const o = cmd === 'gate' ? await runGate({ root, task, enforce: rest.includes('--enforce') }) : await runTrace({ root, task });
      (o.code === 2 ? process.stderr : process.stdout).write(o.text);
      return o.code;
    }
    case 'impact': {
      const task = flag(rest, '--task');
      if (!task) { process.stderr.write(USAGE); return 2; }
      // R-T-025-1, change 7: standard output is the impact file's bytes; the location and any refusal go to standard error.
      const o = await runImpact({ root, task });
      process.stdout.write(o.text);
      process.stderr.write(o.note);
      return o.code;
    }
    case 'level': {
      // LLR-039: no --task is a command line that cannot be read (exit 2); a task id that is not a plain name, too.
      const task = flag(rest, '--task');
      if (!task) { process.stderr.write(USAGE); return 2; }
      const o = await runLevel({ root, task });
      (o.code === 2 ? process.stderr : process.stdout).write(o.text);
      return o.code;
    }
    case 'depgraph': {
      // LLR-034, LLR-035: the paths are the words after --around up to the next word that begins with --.
      const at = rest.indexOf('--around');
      if (at < 0) { process.stdout.write(await depgraph(root)); return 0; }
      const end = rest.findIndex((w, i) => i > at && w.startsWith('--'));
      process.stdout.write((await depgraphAround(root, rest.slice(at + 1, end < 0 ? undefined : end))).text);
      return 0;
    }
    default:
      process.stderr.write(USAGE);
      return cmd === undefined || cmd === '--help' || cmd === '-h' ? 0 : 2;
  }
}

main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (cause) => {
  process.stderr.write(`${cause instanceof Error ? cause.message : String(cause)}\n`);
  process.exitCode = 2;
});
