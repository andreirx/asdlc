Task: T-007

What was done: The builder read the task-related source and tests, implemented start-commit handling in `src/core/task.ts`, `src/tools/candidate.ts`, `src/tools/run-role.ts`, `src/tools/orient.ts`, `src/tools/gate.ts`, and updated tests. The builder added a test for the start-commit behavior and a baseline contrast. The builder wrote F-019, added a dated entry to `process/output/ledger/src.md`, and committed the changes as `6c1d5f1` on `main`.

Checks the role says it ran:
- `npm run typecheck`: passed. Evidence: `process/verification/outputs/T-007/typecheck.txt`.
- `npm test -- src/tools/start-commit.test.ts src/core/task.test.ts --verbose`: 14 passed. Evidence: `process/verification/outputs/T-007/start-commit-tests.txt`.
- `npm test`: 197 passed, 1 failed. The role says the failure is a pre-existing model-name assertion. Evidence: `process/verification/outputs/T-007/npm-test.txt`.
- Jest on `src/tools/run-role.test.ts` in a temporary worktree at baseline `891b1c7`: the same assertion failed. Evidence: `process/verification/outputs/T-007/baseline-run-role-test.txt`.
- `orient --role reviewer --task T-007`: the role says it supplied a 93,362-byte diff from start commit `4ef52f9`. No evidence path was named.

Open items, stop conditions and DECISION_REQUIRED blocks: “The viewer's `/api/diff` and the lexmap hints still compare against `HEAD` (F-018).” “If the header of `status.md` is damaged, the start commit cannot be read and the baseline falls back to `HEAD`.”

Claims a reviewer should verify:
- The role says T-007's candidate is `4ef52f99…+41144ccd…`; no evidence path was named.
- The role says the test demonstrates that a review remains valid after a builder commit, and becomes stale when the `Start commit` line is removed.
- The role says `process/input/assignments.md` changed during the run and was not committed; the change is included in the reviewer diff.
- The role says `.obsidian/` appeared during the run and is untracked.
- The role says `runs/T-007-builder-2.md` is the run record for this run.
