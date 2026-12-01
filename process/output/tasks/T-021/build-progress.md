# T-021 — test report

## Run T-021-builder-1 (purpose specify), 2026-12-01

Baseline: HEAD deea68e. Pre-existing changes, not mine: `process/output/tasks/T-021/status.md` (modified by
run-role), `process/output/tasks/T-021/runs/` (the run record).

Deliverable of this run (level C, brief LLRs; no code): `process/output/llr/LLR-028.md` (a claim's evidence is read
from its whole list item or paragraph; a table row stays its own block) and `process/output/llr/LLR-029.md`
(a backticked `outputs/<T>/name.txt` is read as `process/verification/outputs/<T>/name.txt`). Implementation comes
after their review.

Observations behind the LLRs (OBSERVED: read from the records, no command output stored; nothing was executed):

- `process/verification/gate/T-014.md` lines 13 and 24–26: `evidence:line-35`, `-51`, `-60`. In
  `process/output/tasks/T-014/build-progress.md`, item 1 is lines 35–50 with its full path on line 48; item 2 is
  lines 51–54 with `` `outputs/T-014/usage.txt` `` on line 54; item 4 names `` `outputs/T-014/limits-task-states.txt` ``
  on line 60 itself.
- `process/verification/gate/T-005.md` lines 13 and 24: `evidence:line-59`. In
  `process/output/tasks/T-005/build-progress.md`, the paragraph is lines 58–60 and line 60 holds the full path.
- `src/core/gate.ts` lines 287–289: the check takes `lineEvidence` of the EXECUTED line only; lines 178 and 184–188:
  the forms read today (full path, `BARE_TXT`).

Open point for the reviewer: LLR-028 accepts that two EXECUTED claims in one item or paragraph share its outputs
(stated in the LLR as a limit). A stricter rule (evidence only after the word, up to the next claim) was not chosen:
T-005's line 59 needs the following line, and nothing in F-026 asks to split a paragraph between claims.

NOT RUN: tests, typecheck, gate — no code changed in this run.

## Run T-021-builder-2 (purpose implement), 2026-12-01

Baseline: HEAD 5c9ee3a (start commit deea68e). Pre-existing untracked file, not mine:
`process/output/tasks/T-021/runs/T-021-builder-2.md` (the run record). Changes: `src/core/gate.ts`,
`src/tools/gate.test.ts`. Stored outputs: `process/verification/outputs/T-021/`.

What changed in `src/core/gate.ts`:
- `BARE_TXT` takes a third short form, `` `outputs/<folder>/name.txt` ``, read under
  `process/verification/outputs/<folder>/` (LLR-029). It stays the one pattern for short forms (ledger, T-020), so
  `reportEvidencePaths` (the tool's existence lookup) and the line check read the same names.
- `claimBlock` (not exported) gives the block of a report line (LLR-028): a table row alone, otherwise its list item
  or paragraph. The evidence check takes `lineEvidence` of every line of the block; the finding id, its line number and
  the quoted line stay those of the line with the word; "named:" lists the block's paths.
- One local choice beyond the LLR's words: a heading line that carries the word is a block alone, like a table row
  (the LLR lists headings as stop lines, but does not say what a claim on a heading line reads). Without this, the
  upward walk would take in the paragraph above the heading.

### Checks

1. New tests fail on the unchanged code. EXECUTED. `npm test -- src/tools/gate.test.ts -t "LLR-028|LLR-029"`, with
   the tests written and `src/core/gate.ts` not yet changed. Expected: the cases that need the new reading fail;
   the counterexamples (which guard what must not change) pass. Actual: 11 failed, 9 passed. Output:
   `process/verification/outputs/T-021/implement-tests-before-fix.txt`.
2. Typecheck and build. EXECUTED. `npm run typecheck`; `npm run build`. Expected exit 0, exit 0. Actual: exit 0,
   exit 0. Output: `process/verification/outputs/T-021/implement-typecheck-build.txt`.
3. Whole suite after the change. EXECUTED. `npm test`. Expected: all pass. Actual: 27 suites, 306 tests passed,
   exit 0 (the 20 new tests included). Output: `process/verification/outputs/T-021/implement-test.txt`.
4. Live gate, before and after, every task (T-000 to T-022). EXECUTED. A separate worktree of 5c9ee3a (removed
   afterwards); `npx tsx src/cli/asdlc.ts gate --task <T> --root <worktree>`, first with the worktree's own (old)
   code, then with the changed code of the main tree, on the same records. Expected: T-014 loses
   `evidence:line-35`, `-51`, `-60`; T-005 loses `evidence:line-59`; no other difference. Actual: exactly that;
   the other 21 tasks show no difference (T-012's table rows and the waived lines of T-001, T-002, T-003, T-009 stay
   as they were). Outputs: `process/verification/outputs/T-021/implement-live-gate-before.txt`,
   `process/verification/outputs/T-021/implement-live-gate-after.txt`,
   `process/verification/outputs/T-021/implement-live-gate-diff.txt`.

Each of the four findings that go away, inspected against the report (the claim's own item or paragraph names the
output, and the file exists in the stored "after" lookup):
- T-014 line 35: item 1 (lines 35–50) names `process/verification/outputs/T-014/install-end-to-end.txt` on line 48.
- T-014 line 51: item 2 (lines 51–54) names `outputs/T-014/usage.txt` and `outputs/T-014/commands-in-usage.txt` on
  line 54.
- T-014 line 60: the line itself names `outputs/T-014/limits-task-states.txt`.
- T-005 line 59: the paragraph (lines 58–60) names `process/verification/outputs/T-005/implement-line-width.txt` on
  line 60.

### Requirement → test (all in `src/tools/gate.test.ts`, describe "LLR-028, LLR-029 …")

| Obligation | Test | Result |
|---|---|---|
| LLR-028, T-014 item 1 passes | "T-014 item 1, the output on the item's 14th line, stored" | PASS |
| LLR-028, T-005 lines 58–60 pass | "T-005 lines 58-60, the output on the paragraph's next line, stored" | PASS |
| LLR-028, counterexample: output missing | "T-014 item 1 with its output not stored" (one finding, on the word's line, names the path) | PASS |
| LLR-028, next item / paragraph / table row / heading / parent's next item do not evidence | "LLR-028 counterexample, …" (6 cases) | PASS |
| LLR-028, sub-item and output before the word | "the stored output … evidences the claim" (4 cases) | PASS |
| LLR-029, T-014 line 60 passes | "T-014 line 60, `outputs/T-014/limits-task-states.txt` stored" | PASS |
| LLR-028 + LLR-029, T-014 item 2 passes | "T-014 item 2, `outputs/T-014/usage.txt` stored" | PASS |
| LLR-029, counterexample: file missing | "T-014 line 60 with the file not stored" | PASS |
| LLR-029, folder read as written | "`outputs/T-9/test.txt` names this task's stored output" | PASS |
| LLR-029, forms not read (sub-folder, `.sh`, no backticks) | "a form that is not read (…)" (3 cases) | PASS |
| Preservation: LLR-025 forms, table rows, every other gate test | whole suite, check 3 | PASS |

The fixture lines of T-014 (35–50, 51–54, 60) and T-005 (58–60) are copied unchanged into the test from the reports.

### Not run, limits, open points

- The live check runs the gate with `--root` on a worktree, not on the main tree, so `process/verification/gate/*.md`
  in the main tree are not rewritten by this run. The manager's next `asdlc gate` on T-014 and T-005 rewrites them.
- LLR-028's accepted limit holds in code: two claims in one item or paragraph share its outputs.
- A claim on a continuation line of a parent item, after its sub-items, takes the nearest sub-item as its block
  start (the rule's "nearest line that begins a list item"). No report today has such a line.
- This task's own gate lists lines 21 and 24 of this report (the first run's section): the word is used there in
  prose, not as a claim, and no output is named. They are not changed (the record is published); a waiver or the
  manager's reading decides them.
