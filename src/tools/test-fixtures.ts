/**
 * Fixtures shared by tests, never used by a tool.
 *
 * - `FIXTURE_ASSIGNMENTS`, `writeFixtureAssignments`: a test that needs an assignment writes this table into its
 *   temporary repository, so it does not depend on which models the owner names in the template (F-019; T-007).
 * - `padTables`: a Markdown text with every table's cells padded to the column width, as an editor saves it (T-007,
 *   second correction: a table is found by its header cells, whatever the spacing).
 * - `FAKE_REPLAY`, `RECORDED_MODEL_NOT_FOUND`, `MODEL_NOT_FOUND_SENTENCE`: a fake provider command and the recorded
 *   Codex events of a failed call, for the tests of LLR-019 (T-013).
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { INPUT_DIR } from '../core/layout.js';

/** The role table the run-role tests are written against. The model names are this file's, not the owner's. */
export const FIXTURE_ASSIGNMENTS = `# Assignments — test fixture

| Role | Default | When the task is straightforward (few unknowns, even if large) | When the task is big or architectural |
|---|---|---|---|
| builder | claude / claude-opus-5-5, effort high | codex / gpt-6.1-sol | claude / claude-fable-5-2 |
| reviewer | codex / gpt-6.1-sol | antigravity / gemini-4-hydrogen | codex / gpt-6.1-sol |
| challenger | the reviewer's provider and model | — | — |
| rebutter | the builder's provider and model | — | — |
| req-verifier / trace-verifier / coverage-verifier | (none in this fixture) | | |
| bookkeeper | codex / gpt-6.1-luna, effort low, read-only | | |
| manager | the human-started session | | |
`;

/** Writes `FIXTURE_ASSIGNMENTS` as `process/input/assignments.md` of the repository at `root`. */
export async function writeFixtureAssignments(root: string): Promise<void> {
  await writeFile(join(root, INPUT_DIR, 'assignments.md'), FIXTURE_ASSIGNMENTS, 'utf-8');
}

/** `text` with each table's cells padded with spaces to its column's width and each separator cell as wide. */
export function padTables(text: string): string {
  const lines = text.split('\n');
  const out: string[] = [];
  for (let i = 0; i < lines.length;) {
    if (!lines[i]!.trim().startsWith('|')) { out.push(lines[i]!); i++; continue; }
    let j = i;
    while (j < lines.length && lines[j]!.trim().startsWith('|')) j++;
    const table = lines.slice(i, j).map((l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim()));
    const width = (k: number): number => Math.max(3, ...table.map((r) => (r[k] ?? '').length));
    for (const r of table) out.push(`| ${r.map((c, k) => (/^-+$/.test(c) ? '-'.repeat(width(k)) : c.padEnd(width(k)))).join(' | ')} |`);
    i = j;
  }
  return out.join('\n');
}

/** The fake reads its behaviour from a file beside itself (Jest sandboxes process.env per test file). */
export const FAKE_REPLAY = `#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const cfg = JSON.parse(fs.readFileSync(path.join(path.dirname(fs.realpathSync(process.argv[1])), 'fake.json'), 'utf8'));
fs.readFileSync(0, 'utf8');
process.stdout.write(cfg.stdout || '');
process.stderr.write(cfg.stderr || '');
process.exit(cfg.exitCode || 0);
`;

/**
 * The STDOUT event lines of run T-004-bookkeeper-1, unchanged (stored as
 * process/verification/outputs/T-013/codex-model-not-found-T-004-bookkeeper-1.events.txt). Codex exited 1 with an
 * empty standard error.
 */
export const RECORDED_MODEL_NOT_FOUND = [
  '{"type":"thread.started","thread_id":"01a22cd1-33cf-7822-ae52-a83b648df822"}',
  '{"type":"item.completed","item":{"id":"item_0","type":"error","message":"`--dangerously-bypass-hook-trust` is enabled. Enabled hooks may run without review for this invocation."}}',
  '{"type":"item.completed","item":{"id":"item_1","type":"error","message":"`--dangerously-bypass-hook-trust` is enabled. Enabled hooks may run without review for this invocation."}}',
  '{"type":"item.completed","item":{"id":"item_2","type":"error","message":"Model metadata for `gpt-6.1-luna` not found. Defaulting to fallback metadata; this can degrade performance and cause issues."}}',
  '{"type":"turn.started"}',
  '{"type":"error","message":"{\\"type\\":\\"error\\",\\"status\\":400,\\"error\\":{\\"type\\":\\"invalid_request_error\\",\\"message\\":\\"The \'gpt-6.1-luna\' model is not supported when using Codex with a ChatGPT account.\\",\\"code\\":\\"model_not_found\\",\\"subreason\\":\\"model_not_in_accessible_catalog\\"}}"}',
  '{"type":"turn.failed","error":{"message":"{\\"type\\":\\"error\\",\\"status\\":400,\\"error\\":{\\"type\\":\\"invalid_request_error\\",\\"message\\":\\"The \'gpt-6.1-luna\' model is not supported when using Codex with a ChatGPT account.\\",\\"code\\":\\"model_not_found\\",\\"subreason\\":\\"model_not_in_accessible_catalog\\"}}"}}',
];
export const MODEL_NOT_FOUND_SENTENCE = "The 'gpt-6.1-luna' model is not supported when using Codex with a ChatGPT account.";
