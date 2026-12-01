Task: T-021

What was done: The run record is `process/output/tasks/T-021/runs/T-021-builder-2.md`. The builder implemented LLR-028 and LLR-029 in `src/core/gate.ts`, added tests in `src/tools/gate.test.ts`, and updated the task build report, source ledger, and verification outputs. The builder committed the changes as `c968202`. The run record was not committed because it belongs to run-role.

Checks the builder says it ran:
- New tests before the code change: 11 failed and 9 passed. Evidence: `process/verification/outputs/T-021/implement-tests-before-fix.txt`.
- `npm run typecheck` and `npm run build`: both exited 0. Evidence: `process/verification/outputs/T-021/implement-typecheck-build.txt`.
- `npm test`: 27 suites and 306 tests passed, exit 0. Evidence: `process/verification/outputs/T-021/implement-test.txt`.
- Gate of every task, before and after the change: the four intended findings went away; the other 21 task gates were unchanged. Evidence: `process/verification/outputs/T-021/implement-live-gate-before.txt`, `implement-live-gate-after.txt`, and `implement-live-gate-diff.txt`.

Open items, stop conditions, and DECISION_REQUIRED blocks:
- The builder says the live gate check did not rewrite `process/verification/gate/*.md`; the next gate run on T-014 and T-005 will update those files.
- Two claims in one list item or paragraph share outputs.
- A claim on a parent item's continuation line after sub-items uses the nearest sub-item as its block start; the builder says no report has such a line.
- The builder says T-021's own gate reports lines 21 and 24 of its build report because they use “EXECUTED” in prose, not as claims. The report was committed; a waiver or the manager's reading must settle these findings.
- No `DECISION_REQUIRED` block was reported.

Claims for reviewer verification:
- The builder reports the named tests, typecheck, build, and live gate results; verify them against the evidence files above.
- The builder reports that only the four intended findings changed in the live comparison.
- The builder reports that the tests copy the stated T-014 and T-005 report lines unchanged.
