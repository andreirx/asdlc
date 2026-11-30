/**
 * T-009, LLR-024 (the adapter half) and LLR-023 D-2: every adapter, given a stop request that is aborted while its
 * command runs, stops the command the way it stops one at a deadline and returns `cancelled`; given no `timeout`, it
 * arms no deadline. The command is a fake shell script; everything else is the shipped adapter.
 *
 * @maturity PROTOTYPE
 */

import { chmod, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { ArtifactStorePort, ClockPort } from '../../application/ports/index.js';
import type { ProviderRunnerPort, RunRequest } from '../../application/ports/provider-runner.js';
import { processIsAlive } from '../../tools/lock.js';
import { AntigravityAdapter } from './antigravity/index.js';
import { ClaudeAdapter } from './claude-code/index.js';
import { CodexAdapter } from './codex/index.js';
import { CopilotAdapter } from './copilot/index.js';

const clock: ClockPort = { now: () => '2026-11-30T21:00:00.000Z' };
const store = {} as ArtifactStorePort; // no prompt files are delivered in these requests
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const exists = (p: string): Promise<boolean> => stat(p).then(() => true).catch(() => false);
async function waitFor(check: () => Promise<boolean> | boolean, ms: number, what: string): Promise<void> {
  for (const end = Date.now() + ms; Date.now() < end;) { if (await check()) return; await sleep(20); }
  throw new Error(`timed out waiting for ${what}`);
}

let dir: string;
beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), 'T-009-adapter-stop-')); });
afterEach(async () => { await rm(dir, { recursive: true, force: true }); });

/**
 * A command that says its pid and sleeps 30 s. `withChild`: it starts a child that sleeps and waits for it, to show
 * that a group signal reaches the child. Without it the command execs `sleep`: an adapter that signals only its
 * direct child ends its call only when every holder of the output pipes has exited, so a sleeping grandchild would
 * hold the call for 30 s (process/verification/outputs/T-009/adapter-stop-grandchild.txt; finding F-023).
 */
async function fakeCommand(withChild: boolean): Promise<string> {
  const path = join(dir, 'provider');
  await writeFile(path, withChild
    ? `#!/bin/sh\nsleep 30 &\necho $! > '${dir}/child'\necho $$ > '${dir}/pid'\nwait\n`
    : `#!/bin/sh\necho $$ > '${dir}/pid'\nexec sleep 30\n`);
  await chmod(path, 0o755);
  return path;
}

const ADAPTERS: ReadonlyArray<[string, (command: string) => ProviderRunnerPort, boolean]> = [
  // [name, construction, signals the whole process group]
  ['claude', (command) => new ClaudeAdapter({ logsDir: join(dir, 'logs'), promptRoot: dir, command }, store, clock), true],
  ['codex', (command) => new CodexAdapter({ logsDir: join(dir, 'logs'), promptRoot: dir, command }, store, clock), false],
  ['antigravity', (command) => new AntigravityAdapter({ logsDir: join(dir, 'logs'), promptRoot: dir, command }, store, clock), false],
  ['copilot', (command) => new CopilotAdapter({ logsDir: join(dir, 'logs'), promptRoot: dir, command }, store, clock), false],
];

function request(stop: AbortSignal | undefined): RunRequest {
  return {
    runId: 'T-009-stop-1', taskId: 'T-009', role: 'builder', mode: 'edit', permission: 'write', workingDir: dir, model: 'm',
    delivery: { kind: 'legacy-live-inputs', prompts: [], contextText: 'Build it.' },
    ...(stop ? { stop } : {}),
  };
}

describe.each(ADAPTERS)('%s adapter', (_name, make, group) => {
  it('a stop request aborted while the command runs: the result is cancelled and the process is gone (LLR-024)', async () => {
    const adapter = make(await fakeCommand(group));
    const stop = new AbortController();
    const started = Date.now();
    const running = adapter.run(request(stop.signal));
    await waitFor(() => exists(join(dir, 'pid')), 5_000, 'the command to start');
    const pid = Number(await readFile(join(dir, 'pid'), 'utf-8'));
    stop.abort();
    const result = await running;
    expect(result.status).toBe('cancelled');
    expect(result.error).toBe('Stopped on request: the provider was sent SIGTERM (SIGKILL after the grace period)');
    expect(Date.now() - started).toBeLessThan(5_000 + 3_000); // within the grace period, not the command's 30 s
    expect(processIsAlive(pid)).toBe(false);
    if (group) {
      const child = Number(await readFile(join(dir, 'child'), 'utf-8'));
      await waitFor(() => !processIsAlive(child), 2_000, 'the child of the command to be gone'); // the whole group
    }
  }, 20_000);

  it('a request already aborted before the call: the command is stopped at once (LLR-024)', async () => {
    const adapter = make(await fakeCommand(group));
    const stop = new AbortController();
    stop.abort();
    const started = Date.now();
    const result = await adapter.run(request(stop.signal));
    expect(result.status).toBe('cancelled');
    expect(Date.now() - started).toBeLessThan(8_000);
    if (await exists(join(dir, 'child'))) { const child = Number(await readFile(join(dir, 'child'), 'utf-8')); if (processIsAlive(child)) process.kill(child, 'SIGKILL'); }
  }, 20_000);

  it('no timeout and no stop request: a short command runs to its end (that no deadline is armed is shown by inspection of the diff, LLR-023 D-2)', async () => {
    const path = join(dir, 'quick');
    await writeFile(path, '#!/bin/sh\ncat > /dev/null\nsleep 0.3\nexit 0\n');
    await chmod(path, 0o755);
    const result = await make(path).run(request(undefined));
    expect(result.status).not.toBe('timeout');
    expect(result.status).not.toBe('cancelled');
  }, 20_000);
});

describe('the Claude adapter, no timeout and no stop request', () => {
  it('a short command with valid output ends completed (LLR-023 D-2: no deadline is armed; inspection of the four adapters)', async () => {
    const path = join(dir, 'claude');
    await writeFile(path, `#!/bin/sh\ncat > /dev/null\nsleep 0.3\necho '{"type":"system","subtype":"init","session_id":"s-1"}'\necho '{"type":"result","result":"done","session_id":"s-1"}'\n`);
    await chmod(path, 0o755);
    const result = await new ClaudeAdapter({ logsDir: join(dir, 'logs'), promptRoot: dir, command: path }, store, clock).run(request(undefined));
    expect(result.status).toBe('completed');
    expect(result.outputArtifacts[0]?.content).toBe('done');
  }, 20_000);
});
