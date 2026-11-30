/**
 * Fixtures shared by tests, never used by a tool.
 *
 * - `FIXTURE_ASSIGNMENTS`, `writeFixtureAssignments`: a test that needs an assignment writes this table into its
 *   temporary repository, so it does not depend on which models the owner names in the template (F-019; T-007).
 * - `padTables`: a Markdown text with every table's cells padded to the column width, as an editor saves it (T-007,
 *   second correction: a table is found by its header cells, whatever the spacing).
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
