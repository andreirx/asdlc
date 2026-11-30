/**
 * T-013 exit criterion (LLR-019): the recorded events of the failed Codex call of run T-004-bookkeeper-1, replayed by
 * a fake `codex` behind the real Codex adapter, through `run-role` on a temporary repository. The provider's sentence
 * is in the run result, the run record and the printed output.
 */
import { execFile as execFileCallback } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { CodexAdapter } from '../adapters/providers/codex/index.js';
import type { ArtifactStorePort } from '../application/ports/index.js';
import { transcriptRelPath } from '../core/layout.js';
import { init } from './init.js';
import { renderRunRole, runRole, type RunRoleArgs } from './run-role.js';
import { FAKE_REPLAY, MODEL_NOT_FOUND_SENTENCE, RECORDED_MODEL_NOT_FOUND, writeFixtureAssignments } from './test-fixtures.js';

const execFile = promisify(execFileCallback);
const git = (cwd: string, ...args: string[]): Promise<unknown> => execFile('git', ['-C', cwd, ...args]);

describe('LLR-019 through run-role: a failed Codex call states the provider\'s reason', () => {
  let repo = '';
  let bin = '';
  let tick = 0;
  const write = async (rel: string, text: string): Promise<void> => { await mkdir(join(repo, rel, '..'), { recursive: true }); await writeFile(join(repo, rel), text); };

  beforeEach(async () => {
    repo = await mkdtemp('/private/tmp/T-013-run-');
    bin = await mkdtemp('/private/tmp/T-013-bin-');
    await writeFile(join(bin, 'codex'), FAKE_REPLAY, 'utf-8');
    await chmod(join(bin, 'codex'), 0o755);
    await writeFile(join(bin, 'fake.json'), JSON.stringify({ stdout: RECORDED_MODEL_NOT_FOUND.map((l) => `${l}\n`).join(''), stderr: '', exitCode: 1 }), 'utf-8');
    await git(repo, 'init', '-q'); await git(repo, 'config', 'user.email', 't@example.com'); await git(repo, 'config', 'user.name', 't');
    await init(repo);
    await writeFixtureAssignments(repo); // the bookkeeper is codex / gpt-6.1-luna, as in the recorded run
    await write('process/output/tasks/T-B/task.md', '# T-B\n\nFiles: src/\n\nAcceptance: something.\n');
    await write('process/output/tasks/T-B/status.md', 'State: built\nLevel: C\nOwner: none\n\nLog:\n- proposed\n');
    await write(transcriptRelPath('T-B-builder-1'), '# T-B-builder-1 · builder · claude\n\n- edit `src/a.ts`\n');
    await git(repo, 'add', '-A'); await git(repo, 'commit', '-q', '-m', 'base');
  });
  afterEach(async () => {
    await rm(repo, { recursive: true, force: true });
    await rm(bin, { recursive: true, force: true });
  });

  it('the sentence is in the run result, the run record and the line that says the run failed', async () => {
    const clock = { now: () => new Date(Date.UTC(2026, 10, 30, 14, 17, tick++)).toISOString() };
    const codex = new CodexAdapter({ logsDir: join(repo, 'process/.local/logs'), promptRoot: repo, command: join(bin, 'codex') }, {} as ArtifactStorePort, clock);
    const args: RunRoleArgs = { root: repo, role: 'bookkeeper', task: 'T-B', run: 'T-B-builder-1' };
    const out = await runRole(args, { providers: { codex }, clock });
    if (out.kind !== 'ran') throw new Error(`not launched: ${JSON.stringify(out)}`);

    expect(out.status).toBe('failed');
    expect(out.error).toBe(MODEL_NOT_FOUND_SENTENCE);

    const record = await readFile(join(repo, out.runRecord), 'utf-8');
    expect(record).toContain(`The provider call ended: failed — ${MODEL_NOT_FOUND_SENTENCE}.`);
    expect(record).not.toContain('Unknown error');

    const printed = renderRunRole(args, out);
    expect(printed.split('\n')[0]).toBe(`Run ${out.runId}: failed — ${MODEL_NOT_FOUND_SENTENCE}.`);
    expect(printed).not.toContain('Unknown error');
  });
});
