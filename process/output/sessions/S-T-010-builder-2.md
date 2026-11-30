Task: T-010

What was done: The builder report states that `gate` and `run-role` now use the newest finished builder run’s recorded candidate, or the working tree’s candidate if no builder run has finished. It says the moved-tree line is included when those candidates differ. The report names commit `1e05d9c` and `process/output/tasks/T-010/build-progress.md`.

Checks the report says it ran:
- Baseline `npm test`: 208 passed, exit 0 — `process/verification/outputs/T-010/baseline-npm-test.txt`.
- New tests on baseline: 6 of 6 failed — `process/verification/outputs/T-010/baseline-exit-criterion.txt`.
- Baseline gate portion of the exit-criterion test failed because the gate used the tree’s candidate — `process/verification/outputs/T-010/baseline-exit-criterion-gate.txt`.
- `npm run typecheck`: exit 0 — `process/verification/outputs/T-010/typecheck.txt`.
- T-010 tests: 8 passed — `process/verification/outputs/T-010/t010-tests.txt`.
- Full `npm test`: 216 passed — `process/verification/outputs/T-010/npm-test.txt`.
- Gate on repository records in a temporary worktree: reported as expected — `process/verification/outputs/T-010/live-gate.txt`.
- Live provider run: not run; the report says the next reviewer launch on T-010 is the first live use.

Open item quoted from the report: “DECISION_REQUIRED (F-021, carried from the specify round): T-003's and T-004's approved reviews stay stale under T-010. Recommended: an owner's merge decision plus a waiver of reviewed:review for both. Other options: compare only the content half of the candidate for tasks without a Start commit, or review both tasks again.”

The report also says `PROCESS.md` §2 needs a replacement sentence, but that file is outside the task’s `Files`. It says T-003 and T-004 remain stale under F-021, and that a human input says T-010 should be level B, a decision for the manager.

The task context says this final message is the record; I did not write the session-summary file.
