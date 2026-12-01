Task: T-020

What was done: The builder added support for backticked `…/name.txt` and `.../name.txt` evidence references in the gate reader. The builder added tests, ran checks, wrote the build report and source ledger entry, and committed the changes as `cd39ad6`. The live gate ran in a temporary worktree because it rewrites the committed T-009 gate result. The builder then reported that result was not updated in the main tree and that the run record was left uncommitted.

Checks the builder says it ran:
- `npm test -- src/tools/gate.test.ts -t LLR-025` before the fix: 3 failed, 1 passed, exit 1. Evidence: `process/verification/outputs/T-020/implement-test-before-fix.txt`.
- The same test command after the fix: 4 passed, exit 0. Evidence: `process/verification/outputs/T-020/implement-test-llr025.txt`.
- `npm test`: 27 suites and 286 tests passed, exit 0. Evidence: `process/verification/outputs/T-020/implement-npm-test.txt`.
- `npm run typecheck` and `npm run build`: both exit 0. Evidence: `process/verification/outputs/T-020/implement-typecheck-build.txt`.
- Live gate for T-009 in a detached worktree: builder reports evidence findings only on lines 27, 28, and 75, with the other 13 findings removed. Evidence: `process/verification/outputs/T-020/implement-live-gate-T-009.txt`.

Open items, stop conditions, and DECISION_REQUIRED blocks:
- T-009’s committed gate result still shows the old findings; the manager must rerun the gate when needed.
- `process/output/tasks/T-020/runs/T-020-builder-2.md` was not committed.
- No decision is needed from a human.

Claims a reviewer should verify: The builder reports all checks above as passing and the live gate result as expected; verify them against the named evidence files.
