/**
 * T-013, LLR-019: a failed Codex call carries Codex's own error message. A fake `codex` (`FAKE_REPLAY`) writes the
 * event lines a test gives it, then exits with the test's code; everything else is the shipped adapter.
 *
 * @maturity PROTOTYPE
 */

import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { CodexAdapter } from './index.js';
import type { ArtifactStorePort, ClockPort } from '../../../application/ports/index.js';
import type { RunRequest } from '../../../application/ports/provider-runner.js';
import { FAKE_REPLAY, MODEL_NOT_FOUND_SENTENCE, RECORDED_MODEL_NOT_FOUND } from '../../../tools/test-fixtures.js';

const clock: ClockPort = { now: () => '2026-11-30T14:17:17.390Z' };
const store = {} as ArtifactStorePort; // no prompt files are delivered in these requests

let dir: string;

/** Configures what the fake `codex` writes and how it exits on its next call. */
async function fakeCodex(lines: string[], exitCode: number, stderr = ''): Promise<void> {
  await writeFile(join(dir, 'fake.json'), JSON.stringify({ stdout: lines.map((l) => `${l}\n`).join(''), stderr, exitCode }), 'utf-8');
}

function adapter(): CodexAdapter {
  return new CodexAdapter({ logsDir: join(dir, 'logs'), promptRoot: dir, command: join(dir, 'codex') }, store, clock);
}

function request(): RunRequest {
  return {
    runId: 'T-013-test-1', taskId: 'T-013', role: 'bookkeeper', permission: 'read-only', workingDir: dir, model: 'gpt-6.1-luna',
    delivery: { kind: 'legacy-live-inputs', prompts: [], contextText: 'Summarize.' },
    providerSession: { kind: 'fresh' },
  };
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'T-013-codex-'));
  await writeFile(join(dir, 'codex'), FAKE_REPLAY, 'utf-8');
  await chmod(join(dir, 'codex'), 0o755);
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('LLR-019: a failed Codex call carries the provider\'s own error message', () => {
  test('the recorded model_not_found failure: the error is the provider\'s sentence, not "Unknown error"', async () => {
    await fakeCodex(RECORDED_MODEL_NOT_FOUND, 1);
    const result = await adapter().run(request());
    expect(result.status).toBe('failed');
    expect(result.exitCode).toBe(1);
    expect(result.error).toBe(MODEL_NOT_FOUND_SENTENCE);
    expect(result.providerSessionId).toBe('01a22cd1-33cf-7822-ae52-a83b648df822');
  });

  test('without the turn.failed event: the sentence of the last error event', async () => {
    await fakeCodex(RECORDED_MODEL_NOT_FOUND.filter((l) => !l.includes('"turn.failed"')), 1);
    expect((await adapter().run(request())).error).toBe(MODEL_NOT_FOUND_SENTENCE);
  });

  test('turn.failed comes before an earlier error event', async () => {
    await fakeCodex([RECORDED_MODEL_NOT_FOUND[0]!, '{"type":"error","message":"Reconnecting... 1/5"}', '{"type":"turn.failed","error":{"message":"stream disconnected before completion"}}'], 1);
    expect((await adapter().run(request())).error).toBe('stream disconnected before completion');
  });

  test('a turn.failed message that is plain text, not JSON: that text', async () => {
    await fakeCodex([RECORDED_MODEL_NOT_FOUND[0]!, '{"type":"turn.failed","error":{"message":"You have hit your usage limit."}}'], 1);
    expect((await adapter().run(request())).error).toBe('You have hit your usage limit.');
  });

  test('warning items only, exit 1, empty stderr: the warnings are not used', async () => {
    await fakeCodex(RECORDED_MODEL_NOT_FOUND.slice(0, 5), 1);
    const result = await adapter().run(request());
    expect(result.status).toBe('failed');
    expect(result.error).toBe('Unknown error');
  });

  test('the provider\'s message comes before the adapter\'s protocol complaint (no thread id)', async () => {
    await fakeCodex(RECORDED_MODEL_NOT_FOUND.slice(1), 1);
    const result = await adapter().run(request());
    expect(result.status).toBe('failed');
    expect(result.error).toBe(MODEL_NOT_FOUND_SENTENCE);
  });

  test('R-T-013-1: a changed thread id before the recorded events: the provider\'s sentence, the first thread id kept', async () => {
    await fakeCodex([RECORDED_MODEL_NOT_FOUND[0]!, '{"type":"thread.started","thread_id":"other-thread"}', ...RECORDED_MODEL_NOT_FOUND.slice(1)], 1);
    const result = await adapter().run(request());
    expect(result.status).toBe('failed');
    expect(result.error).toBe(MODEL_NOT_FOUND_SENTENCE);
    expect(result.providerSessionId).toBe('01a22cd1-33cf-7822-ae52-a83b648df822');
  });

  test('R-T-013-1: a non-JSON line before the recorded events: the provider\'s sentence', async () => {
    await fakeCodex([RECORDED_MODEL_NOT_FOUND[0]!, 'not json', ...RECORDED_MODEL_NOT_FOUND.slice(1)], 1);
    const result = await adapter().run(request());
    expect(result.status).toBe('failed');
    expect(result.error).toBe(MODEL_NOT_FOUND_SENTENCE);
  });

  test('standard error is still used when the stream states no reason', async () => {
    await fakeCodex([RECORDED_MODEL_NOT_FOUND[0]!], 2, 'codex: unexpected argument\n');
    expect((await adapter().run(request())).error).toBe('codex: unexpected argument\n');
  });

  test('a successful run with the warning items: completed, no error', async () => {
    await fakeCodex([...RECORDED_MODEL_NOT_FOUND.slice(0, 5), '{"type":"item.completed","item":{"id":"item_3","type":"agent_message","text":"Task: T-004"}}', '{"type":"turn.completed","usage":{}}'], 0);
    const result = await adapter().run(request());
    expect(result.status).toBe('completed');
    expect(result.error).toBeUndefined();
    expect(result.outputArtifacts[0]?.content).toBe('Task: T-004');
  });
});
