/**
 * Codex provider adapter.
 *
 * Implements ProviderRunnerPort for Codex CLI in headless mode.
 * Uses `codex exec` for general tasks, `codex review` for code review.
 *
 * @module adapters/providers/codex
 * @maturity PROTOTYPE
 */

import { codexEvents } from '../../../core/activity.js';
import { startActivityCapture } from '../../activity/capture.js';
import { spawn, type ChildProcess } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, isAbsolute } from 'node:path';

import type { ClockPort, ArtifactStorePort } from '../../../application/ports/index.js';
import type {
  ProviderRunnerPort,
  RunRequest,
  RunResult,
  PreparedRunDelivery,
  RunTextInput,
} from '../../../application/ports/provider-runner.js';
import { frameReviewedInputs } from '../../../application/ports/provider-runner.js';
import { RunStatus } from '../../../core/run-record.js';

/**
 * Configuration for Codex adapter.
 */
export interface CodexAdapterConfig {
  /** Path to logs directory (absolute) */
  readonly logsDir: string;

  /** Path to prompt-asset root (agent-manager; for resolving prompt paths) */
  readonly promptRoot: string;

  /**
   * Absolute path to the shared system-prompt file (e.g. CLAUDE-SYSTEM.txt).
   *
   * When set, the adapter READS the file and injects its content as Codex's
   * `developer_instructions` config (additive on top of Codex base
   * instructions), because `-c key=value` takes an inline value. Absent =>
   * no developer-instructions override (self-host default).
   */
  readonly sharedInstructionPath?: string;

  /** Codex CLI command (default: 'codex') */
  readonly command?: string;

  /** A deadline in ms for a run whose request gives none. Absent: no deadline (LLR-023, D-2). */
  readonly defaultTimeout?: number;

  /** Grace period before SIGKILL after SIGTERM (default: 5000 = 5 sec) */
  readonly killGracePeriod?: number;

  /**
   * Give a WRITE-posture run outbound network inside the `workspace-write`
   * sandbox (Codex default: none — no `npm install`, no cloud CLI). Read-only
   * runs never get it. Set by the relay only for the builder
   * (`--builder-network`); the run then acts with the operator's credentials.
   */
  readonly workspaceWriteNetworkAccess?: boolean;
}

/**
 * Composition error thrown during adapter setup or validation.
 */
export class CodexAdapterCompositionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CodexAdapterCompositionError';
  }
}

/**
 * Codex adapter implementing ProviderRunnerPort.
 *
 * Headless mode only.
 */
/**
 * Internal config with defaults resolved. `sharedInstructionPath` stays optional
 * (it has no default); only command/grace are guaranteed present.
 */
type ResolvedCodexConfig = CodexAdapterConfig & {
  command: string;
  killGracePeriod: number;
};

export class CodexAdapter implements ProviderRunnerPort {
  readonly sessionSupport = 'explicit-id' as const;

  private readonly config: ResolvedCodexConfig;
  private readonly store: ArtifactStorePort;
  private readonly clock: ClockPort;

  /** Lazily-read content of sharedInstructionPath, cached after first run. */
  private sharedInstruction: string | undefined;

  constructor(
    config: CodexAdapterConfig,
    store: ArtifactStorePort,
    clock: ClockPort
  ) {
    this.config = {
      command: 'codex',
      killGracePeriod: 5_000,
      ...config,
    };
    this.store = store;
    this.clock = clock;
  }

  /** Read the shared instruction file once (if configured) and cache it. */
  private async loadSharedInstruction(): Promise<void> {
    if (
      this.config.sharedInstructionPath &&
      this.sharedInstruction === undefined
    ) {
      this.sharedInstruction = await readFile(
        this.config.sharedInstructionPath,
        'utf-8'
      );
    }
  }

  /**
   * Preload the shared instruction so a subsequent buildInvocation() reflects
   * the real argv (including --config developer_instructions). Used by dry-run.
   */
  async prewarm(): Promise<void> {
    await this.loadSharedInstruction();
  }

  async run(request: RunRequest): Promise<RunResult> {
    const startedAt = this.clock.now();
    const prepared = await this.prepareRunDelivery(request);
    const logPath = this.buildLogPath(request, startedAt);

    await mkdir(dirname(logPath), { recursive: true });

    // ACTIVITY-1: completed commands (and file changes, when emitted) from the
    // --json stream, appended live to the run's activity log. Best-effort.
    const capture = await startActivityCapture(request, 'codex', codexEvents, this.clock);
    const execResult = await this.execute(prepared.invocation, request.timeout, new TextDecoder().decode(prepared.stdinBytes), (chunk) => capture.feed(chunk), request.stop);
    const response = request.providerSession
      ? extractCodexJsonResponse(execResult.stdout)
      : { finalText: execResult.stdout };

    const completedAt = this.clock.now();

    await this.writeLog(logPath, request, execResult, startedAt, completedAt);

    const result = this.buildResult(request, execResult, response, logPath, startedAt, completedAt, prepared.receipt);
    await capture.end(result.status);
    return result;
  }

  /** Compose and identify exactly what a live spawn will receive, without spawning. */
  async prepareRunDelivery(request: RunRequest): Promise<PreparedRunDelivery> {
    switch (request.delivery.kind) {
      case 'legacy-live-inputs': {
        await this.loadSharedInstruction();
        const promptContents: string[] = [];
        for (const prompt of request.delivery.prompts) {
          if (isAbsolute(prompt.path)) throw new CodexAdapterCompositionError(`Prompt path must be repo-relative, got absolute path: ${prompt.path}`);
          const asset = await this.store.readPromptAsset(join(this.config.promptRoot, prompt.path));
          if (asset.digest !== prompt.digest) throw new CodexAdapterCompositionError(`Prompt digest mismatch for ${prompt.path}. Expected ${prompt.digest}, got ${asset.digest}.`);
          promptContents.push(asset.content);
        }
        const parts = [...promptContents];
        if (request.delivery.contextText) parts.push(request.delivery.contextText);
        return { invocation: this.buildInvocation(request), stdinBytes: new TextEncoder().encode(parts.join('\n\n---\n\n')), receipt: { kind: 'legacy-live-inputs' } };
      }
      case 'reviewed-input-snapshots': {
        verifyReviewedInputs(request.delivery.common, request.delivery.roleSpecific);
        const shared = reviewedShared(request.delivery.common);
        const stdinBytes = frameReviewedInputs([...request.delivery.common.filter((item) => item !== shared), ...request.delivery.roleSpecific]);
        return {
          invocation: this.buildInvocation(request, new TextDecoder('utf-8', { fatal: true }).decode(shared.bytes)),
          stdinBytes,
          receipt: {
            kind: 'reviewed-input-snapshots', contract: request.delivery.contract,
            channels: [
              { channel: 'shared-instruction', mechanism: 'codex-developer-instructions', sha256: shared.sha256, byteLength: shared.bytes.byteLength },
              { channel: 'stdin', mechanism: 'stdin', sha256: digest(stdinBytes), byteLength: stdinBytes.byteLength },
            ],
          },
        };
      }
    }
  }

  /**
   * Build the full provider invocation: command, argv, and working directory.
   *
   * Codex accepts an explicit `-C <dir>` working root AND honors the spawned
   * process cwd; both are set to the target repo when `request.workingDir` is
   * provided so config/AGENTS.md resolution is unambiguous.
   */
  buildInvocation(request: RunRequest, sharedInstruction = this.sharedInstruction): {
    command: string;
    args: string[];
    cwd: string;
  } {
    return {
      command: this.config.command,
      args: this.buildArgs(request, sharedInstruction),
      cwd: request.workingDir ?? this.config.promptRoot,
    };
  }

  private buildArgs(request: RunRequest, sharedInstruction = this.sharedInstruction): string[] {
    // exec = non-interactive headless run.
    const args: string[] = ['exec'];

    const appendParentPosture = () => {
      if (request.permission === 'write') args.push('--sandbox', 'workspace-write');
      else if (request.permission === 'read-only') args.push('--sandbox', 'read-only');
      if (request.workingDir) args.push('-C', request.workingDir);
    };

    // Resume syntax requires sandbox/cwd on parent `exec`. Fresh calls retain
    // the predecessor argv order to minimize unrelated routing change.
    if (request.providerSession?.kind === 'resume') {
      appendParentPosture();
      args.push('resume', request.providerSession.sessionId);
    }

    // Model override. Codex accepts these options on both fresh `exec` and the
    // `exec ... resume <id>` subcommand selected above.
    if (request.model) {
      args.push('--model', request.model);
    }

    // Codex CLI exposes reasoning effort through config overrides, not a
    // dedicated `codex exec` flag.
    if (request.effort) {
      args.push('--config', `model_reasoning_effort="${request.effort}"`);
    }

    // Opt-in network for a write-posture run; a config override is accepted on
    // fresh `exec` and on `exec ... resume` like the effort override above.
    if (this.config.workspaceWriteNetworkAccess === true && request.permission === 'write') {
      args.push('--config', 'sandbox_workspace_write.network_access=true');
    }

    // Shared house-rules layer delivered as developer-instructions (additive on
    // top of Codex base instructions). JSON-encoded so it is a valid TOML basic
    // string for `-c key=value` parsing (newlines/quotes safely escaped).
    if (sharedInstruction !== undefined) {
      args.push(
        '--config',
        `developer_instructions=${JSON.stringify(sharedInstruction)}`
      );
    }

    if (request.providerSession?.kind !== 'resume') appendParentPosture();

    // JSON events expose `thread.started.thread_id`; only managed role calls
    // need the protocol. The adapter extracts agent text before returning it.
    if (request.providerSession) {
      args.push('--json');
    }

    // Prompt via stdin (positional argument)
    args.push('-');

    return args;
  }

  private buildLogPath(request: RunRequest, timestamp: string): string {
    const ts = timestamp
      .replace(/:/g, '-')
      .replace(/\.\d{3}Z$/, 'Z')
      .replace('T', '_');

    const filename = `${ts}__${request.role}__codex__task-${request.taskId}.txt`;
    return join(this.config.logsDir, filename);
  }

  private async execute(
    invocation: { command: string; args: string[]; cwd: string },
    timeout: number | undefined,
    stdinContent: string,
    onStdout?: (chunk: Buffer) => void,
    stop?: AbortSignal
  ): Promise<ExecResult> {
    const effectiveTimeout = timeout ?? this.config.defaultTimeout;

    return new Promise((resolve, reject) => {
      let proc: ChildProcess;

      try {
        proc = spawn(invocation.command, invocation.args, {
          stdio: ['pipe', 'pipe', 'pipe'],
          cwd: invocation.cwd,
        });
      } catch (err) {
        reject(
          new CodexAdapterCompositionError(
            `Failed to spawn process: ${err instanceof Error ? err.message : String(err)}`
          )
        );
        return;
      }

      let stdout = '';
      let stderr = '';
      let timedOut = false;
      let processExited = false;
      let killTimer: ReturnType<typeof setTimeout> | undefined;

      const stopProcess = () => {
        proc.kill('SIGTERM');
        killTimer = setTimeout(() => {
          if (!processExited) {
            proc.kill('SIGKILL');
          }
        }, this.config.killGracePeriod);
      };

      // A deadline only when one is given (LLR-023): run-role's time limit is a point to check progress, not a kill.
      const termTimer = effectiveTimeout === undefined ? undefined : setTimeout(() => {
        timedOut = true;
        stopProcess();
      }, effectiveTimeout);

      // A stop request (LLR-024): the same sequence; the run ends `cancelled`.
      let stopped = false;
      const onStop = () => {
        if (processExited || stopped) return;
        stopped = true;
        stopProcess();
      };
      stop?.addEventListener('abort', onStop, { once: true });
      if (stop?.aborted) onStop();

      const cleanup = () => {
        processExited = true;
        clearTimeout(termTimer);
        stop?.removeEventListener('abort', onStop);
        if (killTimer !== undefined) {
          clearTimeout(killTimer);
        }
      };

      proc.stdout?.on('data', (data: Buffer) => {
        stdout += data.toString();
        onStdout?.(data);
      });

      proc.stderr?.on('data', (data: Buffer) => {
        stderr += data.toString();
      });

      proc.on('close', (code) => {
        cleanup();
        resolve({
          stdout,
          stderr,
          exitCode: code ?? 1,
          timedOut,
          stopped,
        });
      });

      proc.on('error', (err) => {
        cleanup();

        const errWithCode = err as NodeJS.ErrnoException;
        if (errWithCode.code === 'ENOENT') {
          reject(
            new CodexAdapterCompositionError(
              `Codex CLI not found: '${this.config.command}' is not installed or not in PATH`
            )
          );
          return;
        }
        if (errWithCode.code === 'EACCES') {
          reject(
            new CodexAdapterCompositionError(
              `Permission denied executing '${this.config.command}'`
            )
          );
          return;
        }

        resolve({
          stdout,
          stderr,
          exitCode: 1,
          timedOut: false,
          stopped,
          error: err.message,
        });
      });

      if (proc.stdin) {
        proc.stdin.on('error', (err) => {
          stderr += `\n[stdin write error: ${err.message}]`;
        });

        proc.stdin.write(stdinContent, (err) => {
          if (err) {
            stderr += `\n[stdin write callback error: ${err.message}]`;
          }
          proc.stdin?.end();
        });
      }
    });
  }

  private async writeLog(
    logPath: string,
    request: RunRequest,
    result: ExecResult,
    startedAt: string,
    completedAt: string
  ): Promise<void> {
    const lines: string[] = [
      `# Run Log`,
      ``,
      `Run ID: ${request.runId}`,
      `Task: ${request.taskId}`,
      `Role: ${request.role}`,
      `Provider: codex`,
      `Started: ${startedAt}`,
      `Completed: ${completedAt}`,
      `Exit Code: ${result.exitCode}`,
    ];

    if (result.timedOut) {
      lines.push(`Timed Out: yes`);
    }
    if (result.error) {
      lines.push(`Error: ${result.error}`);
    }

    lines.push(
      ``,
      `## Prompts`,
      ``,
      ...(request.delivery.kind === 'legacy-live-inputs'
        ? request.delivery.prompts.map((p) => `- ${p.path} (${p.digest})`)
        : [...request.delivery.common, ...request.delivery.roleSpecific].map((p) => `- ${p.origin === 'file' ? p.path : p.label} (${p.sha256})`)),
      ``,
      `## STDOUT`,
      ``,
      '```',
      result.stdout,
      '```',
      ``,
      `## STDERR`,
      ``,
      '```',
      result.stderr,
      '```'
    );

    await writeFile(logPath, lines.join('\n'), 'utf-8');
  }

  private buildResult(
    request: RunRequest,
    execResult: ExecResult,
    response: CodexResponse,
    logPath: string,
    startedAt: string,
    completedAt: string,
    deliveryReceipt: RunResult['deliveryReceipt']
  ): RunResult {
    let status: RunStatus;
    if (execResult.stopped) {
      status = RunStatus.CANCELLED;
    } else if (execResult.timedOut) {
      status = RunStatus.TIMEOUT;
    } else if (execResult.exitCode !== 0 || execResult.error || response.protocolError) {
      status = RunStatus.FAILED;
    } else {
      status = RunStatus.COMPLETED;
    }

    const outputArtifacts =
      status === RunStatus.COMPLETED && response.finalText.trim()
        ? [
            {
              suggestedPath: `${request.role}-output.md`,
              type: 'provider-output',
              content: response.finalText,
            },
          ]
        : [];

    const result: RunResult = {
      runId: request.runId,
      status,
      outputArtifacts,
      logPath,
      startedAt,
      completedAt,
      deliveryReceipt,
      ...(response.sessionId !== undefined ? { providerSessionId: response.sessionId } : {}),
    };

    if (status === RunStatus.CANCELLED) {
      (result as { error: string }).error = 'Stopped on request: the provider was sent SIGTERM (SIGKILL after the grace period)';
    }

    if (status === RunStatus.FAILED || status === RunStatus.TIMEOUT) {
      (result as { exitCode: number }).exitCode = execResult.exitCode;
      // LLR-019: the provider's own message for the failure comes before any text the adapter makes up.
      (result as { error: string }).error =
        execResult.error ?? response.providerError ?? response.protocolError ?? (execResult.stderr || 'Unknown error');
    }

    return result;
  }
}

function digest(bytes: Uint8Array): string {
  return `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
}

function verifyReviewedInputs(common: readonly RunTextInput[], roleSpecific: readonly RunTextInput[]): void {
  if (common.length === 0 || roleSpecific.length === 0) throw new CodexAdapterCompositionError('Reviewed input arrays must be non-empty.');
  for (const input of [...common, ...roleSpecific]) {
    if (digest(input.bytes) !== input.sha256) throw new CodexAdapterCompositionError(`Reviewed input digest mismatch for ${input.origin === 'file' ? input.path : input.label}.`);
    try { new TextDecoder('utf-8', { fatal: true }).decode(input.bytes); }
    catch { throw new CodexAdapterCompositionError(`Reviewed input is not UTF-8 for ${input.origin === 'file' ? input.path : input.label}.`); }
  }
}

function reviewedShared(common: readonly RunTextInput[]): RunTextInput {
  const matches = common.filter((input) => input.purpose === 'shared-instruction');
  if (matches.length !== 1 || !matches[0]) throw new CodexAdapterCompositionError('Reviewed delivery requires exactly one shared-instruction common input.');
  return matches[0];
}

interface ExecResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  timedOut: boolean;
  /** The run's stop request was aborted while the process ran (LLR-024). */
  stopped: boolean;
  error?: string;
}

interface CodexResponse {
  finalText: string;
  sessionId?: string;
  /** The provider's own message for a failure (LLR-019): from `turn.failed`, else from the last `error` event. */
  providerError?: string;
  protocolError?: string;
}

/**
 * Extract the role-facing text, the native thread id and the provider's own failure message from Codex JSONL.
 * `item.completed` items of type `error` are not failure messages: Codex sends them as warnings in successful runs.
 */
function extractCodexJsonResponse(stdout: string): CodexResponse {
  let sessionId: string | undefined;
  let finalText = '';
  // Read from the whole stream, so a return on a protocol complaint below keeps it (R-T-013-1).
  const providerError = codexProviderError(stdout);
  const found = (): Pick<CodexResponse, 'sessionId' | 'providerError'> =>
    ({ ...(sessionId ? { sessionId } : {}), ...(providerError !== undefined ? { providerError } : {}) });
  for (const line of stdout.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let value: unknown;
    try {
      value = JSON.parse(trimmed);
    } catch {
      return { finalText, ...found(), protocolError: 'Codex session output contained a non-JSON event.' };
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const event = value as Record<string, unknown>;
    if (event.type === 'thread.started' && typeof event.thread_id === 'string') {
      if (sessionId !== undefined && sessionId !== event.thread_id) {
        return { finalText, ...found(), protocolError: `Codex session output changed thread id from '${sessionId}' to '${event.thread_id}'.` };
      }
      sessionId = event.thread_id;
    }
    if (event.type === 'item.completed' && event.item && typeof event.item === 'object' && !Array.isArray(event.item)) {
      const item = event.item as Record<string, unknown>;
      if (item.type === 'agent_message' && typeof item.text === 'string') finalText = item.text;
    }
  }
  if (sessionId === undefined) {
    return { finalText, ...found(), protocolError: 'Codex session output did not identify a thread.' };
  }
  return { finalText, ...found() };
}

/**
 * Codex's own message for a failure, from every JSON line of the stream (a line that is not JSON is passed over): the
 * message of the last `turn.failed`, else of the last top-level `error` event (LLR-019).
 */
function codexProviderError(stdout: string): string | undefined {
  let turnFailed: string | undefined;
  let lastError: string | undefined;
  for (const line of stdout.split('\n')) {
    let value: unknown;
    try {
      value = JSON.parse(line.trim());
    } catch {
      continue;
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
    const event = value as Record<string, unknown>;
    if (event.type === 'error' && typeof event.message === 'string') lastError = codexErrorSentence(event.message);
    if (event.type === 'turn.failed' && event.error && typeof event.error === 'object' && !Array.isArray(event.error)) {
      const message = (event.error as Record<string, unknown>).message;
      if (typeof message === 'string') turnFailed = codexErrorSentence(message);
    }
  }
  return turnFailed ?? lastError;
}

/**
 * The sentence of a Codex error message. Codex passes the API's error body on as the message text
 * (`{"type":"error","status":400,"error":{"message":"The '<model>' model is not supported …"}}`); the sentence is its
 * `error.message`. A message that is not such a JSON object is the sentence as it is.
 */
function codexErrorSentence(message: string): string {
  try {
    const body: unknown = JSON.parse(message);
    if (body && typeof body === 'object' && !Array.isArray(body)) {
      const error = (body as Record<string, unknown>).error;
      if (error && typeof error === 'object' && !Array.isArray(error)) {
        const inner = (error as Record<string, unknown>).message;
        if (typeof inner === 'string' && inner.trim() !== '') return inner;
      }
    }
  } catch {
    // Not JSON: the message is the sentence.
  }
  return message;
}
