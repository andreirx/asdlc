/**
 * T-003 exit check (LLR-008 a/b): interruption and restart, with real processes and a fake provider, before any
 * live run. The `asdlc run-role` command is started as its own process; the provider is a fake `claude` command
 * first on the PATH, so the shipped Claude adapter, the activity capture and the composition root are all in play.
 * `run-role` is killed with SIGKILL while the fake provider is blocked; the same command line is then run again.
 */
import { execFile as execFileCallback, spawn } from 'node:child_process';
import { chmod, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { candidateOfTask, type TaskCandidate } from './candidate.js';
import { init } from './init.js';
import { writeFixtureAssignments } from './test-fixtures.js';

/** The candidate of a task that has one (LLR-017); a test that meets an unknown candidate fails here. */
const known = (c: TaskCandidate): Extract<TaskCandidate, { kind: 'known' }> => { if (c.kind !== 'known') throw new Error(c.reason); return c; };

const execFile = promisify(execFileCallback);
const exists = (p: string): Promise<boolean> => stat(p).then(() => true).catch(() => false);
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
async function waitFor(path: string, ms: number): Promise<void> {
  for (const end = Date.now() + ms; Date.now() < end;) { if (await exists(path)) return; await sleep(25); }
  throw new Error(`timed out waiting for ${path}`);
}

/** Speaks the part of Claude Code's stream-json protocol the adapter reads: a session id and a result. */
const FAKE_CLAUDE = `#!/usr/bin/env node
const fs = require('node:fs');
const dir = process.env.FAKE_PROVIDER_DIR;
let input = '';
process.stdin.on('data', (d) => { input += d; });
process.stdin.on('end', () => {
  fs.appendFileSync(dir + '/argv', process.argv.slice(2).join(' ') + '\\n');
  fs.writeFileSync(dir + '/stdin', input);
  fs.writeFileSync(dir + '/started', String(process.pid));
  const finish = () => {
    if (fs.existsSync(dir + '/block')) { setTimeout(finish, 25); return; }
    fs.writeFileSync('src/built.ts', 'export const built = 1;\\n');
    console.log(JSON.stringify({ type: 'system', subtype: 'init', session_id: 'fake-session-1' }));
    console.log(JSON.stringify({ type: 'result', result: 'built', session_id: 'fake-session-1' }));
  };
  finish();
});
`;

describe('run-role: interruption and restart with a fake provider process', () => {
  const asdlcRoot = process.cwd();
  let repo = ''; let fake = '';
  beforeAll(async () => {
    repo = await mkdtemp('/private/tmp/T-003-restart-');
    fake = await mkdtemp('/private/tmp/T-003-fake-');
    await writeFile(join(fake, 'claude'), FAKE_CLAUDE); await chmod(join(fake, 'claude'), 0o755);
    const git = (...args: string[]): Promise<unknown> => execFile('git', ['-C', repo, ...args]);
    await git('init', '-q'); await git('config', 'user.email', 't@example.com'); await git('config', 'user.name', 't');
    await init(repo);
    await writeFixtureAssignments(repo); // F-019: the test's own models, not the owner's
    await mkdir(join(repo, 'src')); await writeFile(join(repo, 'src/orders.ts'), 'export const one = 1;\n');
    await mkdir(join(repo, 'process/output/tasks/T-B'), { recursive: true });
    await writeFile(join(repo, 'process/output/tasks/T-B/task.md'), '# T-B\n\nFiles: src/\n\nAcceptance: built exists.\n');
    await writeFile(join(repo, 'process/output/tasks/T-B/status.md'), 'State: specified\nLevel: C\nOwner: none\nBuilder conversation: none\n\nLog:\n- proposed\n');
    await git('add', '-A'); await git('commit', '-q', '-m', 'base');
  });
  afterAll(async () => { await rm(repo, { recursive: true, force: true }); await rm(fake, { recursive: true, force: true }); });

  const env = (): NodeJS.ProcessEnv => ({ ...process.env, PATH: `${fake}:${process.env['PATH'] ?? ''}`, FAKE_PROVIDER_DIR: fake, ASDLC_RUN_LEASE_SECONDS: '1' });
  const command = (...extra: string[]): string[] => ['--import', 'tsx', join(asdlcRoot, 'src/cli/asdlc.ts'), 'run-role', '--role', 'builder', '--task', 'T-B', '--purpose', 'implement', '--root', repo, ...extra];
  const runToEnd = async (...extra: string[]): Promise<string> => (await execFile(process.execPath, command(...extra), { cwd: asdlcRoot, env: env() })).stdout;
  const record = (n: number): Promise<string> => readFile(join(repo, `process/output/tasks/T-B/runs/T-B-builder-${n}.md`), 'utf-8');

  it('killed mid-run, the same command completes the same run with no repair step; a third call launches nothing; --again is run 2', async () => {
    await writeFile(join(fake, 'block'), '');
    const first = spawn(process.execPath, command(), { cwd: asdlcRoot, env: env(), stdio: 'ignore' });
    const exited = new Promise<NodeJS.Signals | null>((r) => first.on('exit', (_code, signal) => r(signal)));
    await waitFor(join(fake, 'started'), 20_000);

    // in flight: the launch form of the record, the run lock and the working-tree lock
    expect(await record(1)).not.toMatch(/^Ended:/m);
    expect((await readdir(join(repo, 'process/.local/locks'))).sort()).toEqual(['T-B-builder-1', 'worktree']);

    first.kill('SIGKILL');
    expect(await exited).toBe('SIGKILL');
    process.kill(Number(await readFile(join(fake, 'started'), 'utf-8')), 'SIGKILL'); // the orphaned provider
    // what the interruption left: the launch record and both locks, nothing else of the run
    expect(await record(1)).not.toMatch(/^Ended:/m);
    expect((await readdir(join(repo, 'process/.local/locks'))).sort()).toEqual(['T-B-builder-1', 'worktree']);
    expect(await exists(join(repo, 'src/built.ts'))).toBe(false);

    await rm(join(fake, 'block')); await rm(join(fake, 'started'));
    await sleep(1300); // the locks of the dead process expire (lease 1 s)

    const second = await runToEnd();
    expect(second).toContain('Run T-B-builder-1 (an interrupted run, repeated): completed.');
    const done = await record(1);
    expect(done).toMatch(/^Ended: .+\nOutcome: completed\nConversation: fresh fake-session-1\nCandidate: [0-9a-f]{40}\+[0-9a-f]{64}$/m);
    const candidate = /^Candidate: (.+)$/m.exec(done)![1]!;
    // the files of a finished builder run, and no others: one run record, its transcript and activity; no lock, no patch
    expect(await readdir(join(repo, 'process/output/tasks/T-B/runs'))).toEqual(['T-B-builder-1.md']);
    expect(await readdir(join(repo, 'process/.local/locks'))).toEqual([]);
    expect(await readdir(join(repo, 'process/.local/transcripts'))).toEqual(['T-B-builder-1.md']);
    expect(await readdir(join(repo, 'process/.local/activity'))).toEqual(['T-B-builder-1.ndjson']);
    expect(await exists(join(repo, 'process/.local/candidates'))).toBe(false);
    expect(candidate).toBe((known(await candidateOfTask(repo, 'T-B', ['src/']))).candidate); // the tree with src/built.ts, as the run left it
    expect(await readFile(join(repo, 'process/output/tasks/T-B/status.md'), 'utf-8')).toContain('Builder conversation: fake-session-1\n');
    // the provider received the pack on standard input and the posture on its command line
    expect(await readFile(join(fake, 'stdin'), 'utf-8')).toMatch(/^=== AGENTS\.md \(sha256:[0-9a-f]{64}\)\n/);
    const argv = (await readFile(join(fake, 'argv'), 'utf-8')).trimEnd().split('\n');
    expect(argv).toHaveLength(2); // the interrupted attempt and its repetition
    expect(argv[1]).toContain('--model claude-opus-5-5 --effort high --dangerously-skip-permissions');
    expect(argv[1]).not.toContain('--resume');

    const third = await runToEnd();
    expect(third).toContain('Not launched (builder on T-B): run T-B-builder-1 already completed with the same pack');
    expect((await readFile(join(fake, 'argv'), 'utf-8')).trimEnd().split('\n')).toHaveLength(2);

    const fourth = await runToEnd('--again');
    expect(fourth).toContain('Run T-B-builder-2: completed.');
    expect(await record(2)).toMatch(/^Conversation: continued fake-session-1$/m);
    expect((await readFile(join(fake, 'argv'), 'utf-8')).trimEnd().split('\n')[2]).toContain('--resume fake-session-1');
  }, 60_000);
});
