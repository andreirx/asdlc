Task: T-027

What was done: The builder changed `insideRepository` in `src/core/trace.ts` to use the result of `foldPath`. The builder added unit tests for paths that fold outside or back inside the repository, and a gathering-boundary test for lookup, trace-check, and linking behavior. The builder added a dated entry to `process/output/llr/LLR-051.md` and a round 8 report to `process/output/tasks/T-027/build-progress.md`. The builder reported committing the change as `e533770`. The run record `runs/T-027-builder-8.md` was left uncommitted. Temporary folders were removed.

Checks the builder said it ran:
- Targeted tests: 7 passed. No evidence path was named.
- Full suite: 36 suites and 592 tests passed, exit 0. Evidence: `process/verification/outputs/T-027/revise4-test.txt`.
- Typecheck: exit 0. Evidence: `process/verification/outputs/T-027/revise4-typecheck.txt`.
- Gate comparison for every task: 37 tasks, 0 changed, 0 new findings. Evidence: `process/verification/outputs/T-027/revise4-gate-compare.txt`.
- Trace for T-026 matched round 7 byte for byte after excluding the first line. Evidence: `process/verification/outputs/T-027/revise4-live-trace-T-026.txt`.

Open items, as stated: F-040 point 3, R-T-027-1 change 5, and the level-C special-character case remain open. T-027’s `task.md` still needs its `Tests` line from the manager. No `DECISION_REQUIRED`.

Claims a reviewer should verify: The builder said the working-tree run record was left uncommitted, but the edit list does not show it. The targeted test result has no named evidence path. The claim that the old code produced one lookup and five false findings is attributed to reviewer reproduction R-T-027-3.
