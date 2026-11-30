/**
 * T-013, LLR-019: a failed Claude Code call carries Claude's own error message before the adapter's protocol
 * complaint. A fake `claude` (`FAKE_REPLAY`) writes the stream lines a test gives it, then exits with the test's
 * code; everything else is the shipped adapter.
 *
 * @maturity PROTOTYPE
 */

import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ClaudeAdapter } from './index.js';
import type { ArtifactStorePort, ClockPort } from '../../../application/ports/index.js';
import type { RunRequest } from '../../../application/ports/provider-runner.js';
import { FAKE_REPLAY } from '../../../tools/test-fixtures.js';

const clock: ClockPort = { now: () => '2026-11-30T12:00:00.000Z' };
const store = {} as ArtifactStorePort; // no prompt files are delivered in these requests

let dir: string;

async function fakeClaude(lines: string[], exitCode: number, stderr = ''): Promise<void> {
  await writeFile(join(dir, 'fake.json'), JSON.stringify({ stdout: lines.map((l) => `${l}\n`).join(''), stderr, exitCode }), 'utf-8');
}

function adapter(): ClaudeAdapter {
  return new ClaudeAdapter({ logsDir: join(dir, 'logs'), promptRoot: dir, command: join(dir, 'claude') }, store, clock);
}

function request(): RunRequest {
  return {
    runId: 'T-013-test-1', taskId: 'T-013', role: 'builder', mode: 'edit', permission: 'write', workingDir: dir, model: 'claude-opus-5-5',
    delivery: { kind: 'legacy-live-inputs', prompts: [], contextText: 'Build it.' },
    providerSession: { kind: 'fresh' },
  };
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'T-013-claude-'));
  await writeFile(join(dir, 'claude'), FAKE_REPLAY, 'utf-8');
  await chmod(join(dir, 'claude'), 0o755);
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('LLR-019: a failed Claude Code call carries the provider\'s own error message', () => {
  test('an is_error result with no session id: the result\'s text, not "did not identify a session"', async () => {
    await fakeClaude(['{"type":"result","subtype":"success","is_error":true,"result":"API Error: 404 model: claude-x not found"}'], 1);
    const result = await adapter().run(request());
    expect(result.status).toBe('failed');
    expect(result.error).toBe('API Error: 404 model: claude-x not found');
  });

  test('an is_error result with a session id: the result\'s text (unchanged behaviour)', async () => {
    await fakeClaude([
      '{"type":"system","subtype":"init","session_id":"s-1"}',
      '{"type":"result","subtype":"success","is_error":true,"result":"Credit balance is too low","session_id":"s-1"}',
    ], 1);
    const result = await adapter().run(request());
    expect(result.status).toBe('failed');
    expect(result.error).toBe('Credit balance is too low');
    expect(result.providerSessionId).toBe('s-1');
  });

  test('R-T-013-1: an is_error result on a changed session id: the result\'s text, the first session id kept', async () => {
    await fakeClaude([
      '{"type":"system","subtype":"init","session_id":"s-1"}',
      '{"type":"result","subtype":"success","is_error":true,"result":"Credit balance is too low","session_id":"s-2"}',
    ], 1);
    const result = await adapter().run(request());
    expect(result.status).toBe('failed');
    expect(result.error).toBe('Credit balance is too low');
    expect(result.providerSessionId).toBe('s-1');
  });

  test('no stated reason and no session id: the protocol complaint (unchanged behaviour)', async () => {
    await fakeClaude([], 1);
    expect((await adapter().run(request())).error).toBe('Claude session output did not identify a session.');
  });
});
