Task: T-008

What was done: The builder read the task records and tests, then added tests for LLR-020 and LLR-021. The builder changed `src/core/gate.ts` and `src/tools/orient.ts`, ran the checks listed below, wrote the build report and ledger entry, and committed the changes as `421aabe`. The builder reported that it did not commit `runs/T-008-builder-2.md`.

Checks the builder says it ran:
- Gate tests before the fix: 2 failed and 2 passed. Evidence: `process/verification/outputs/T-008/gate-tests-before-fix.txt`.
- Gate tests after the fix: 69 passed. Evidence: `process/verification/outputs/T-008/gate-tests-after-fix.txt`.
- Orientation tests on baseline `357376d`: 11 failed at the “Not resolved” assertion and 3 passed. Evidence: `process/verification/outputs/T-008/orient-tests-on-baseline.txt`.
- `npm run typecheck`: exit 0. Evidence: `process/verification/outputs/T-008/typecheck.txt`.
- `npm test`: 24 suites and 251 tests passed. Evidence: `process/verification/outputs/T-008/test.txt`.
- `asdlc orient --role manager --task T-008`: exit 0. Evidence: `process/verification/outputs/T-008/live-orient-manager-T-008.txt`.
- The live gate was not run because it rewrites the gate record; the builder reports that tests exercised the gate on temporary repositories.

Open items and stop condition:
- The builder reports that LLR-021’s open point remains undecided: whether `run-role` should pass “Not resolved” entries to a headless role. The builder made no change to `run-role`.
- The builder reports that F-017’s status remains open and needs a manager record.
- `task.md` names no `Tests`; the builder identifies `src/tools/gate.test.ts` for LLR-020 and `src/tools/orientation.test.ts` for LLR-021.

No independent assessment was performed. The required orientation command could not run: it failed with `EPERM` while `tsx` tried to create an IPC pipe. The CLAUDE.md file was not present at the repository root.
