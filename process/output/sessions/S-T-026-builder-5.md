Task: T-026

What was done: The builder read the independence code and the gate tool’s record reader. They updated the B/A independence check and record reader to retain unreadable run files, treat certain missing or `unknown` inputs as unreadable, and report unknown evidence. They added nine tests, including a C-level preservation test. They ran the tests on the prior code in a temporary worktree, then ran the full suite, typecheck, and live gates in a temporary clone. They wrote finding F-039, a dated correction to DDD-006, the build report, and a ledger entry. They committed the changes as `0fbf10f`.

Checks the role says it ran:
- New tests on prior code: eight tests for the three changes failed; the C preservation test passed. Evidence: `process/verification/outputs/T-026/revise-1-baseline.txt`.
- Full suite: 34 suites and 511 tests passed. Evidence: `process/verification/outputs/T-026/revise-1-test-full.txt`.
- Typecheck: clean. Evidence: `process/verification/outputs/T-026/revise-1-typecheck.txt`.
- Live gates for T-023, T-024, T-025, T-035, T-036, and T-026: results matched expectations. Evidence: `process/verification/outputs/T-026/revise-1-live-gate.txt`.

Open items and stop conditions:
- “Coverage of changed lines (level B): no coverage tool yet (T-028). NOT RUN.”
- The unreadable-file tests use `chmod 000`; the role says they would fail if the suite runs as root.
- Finding F-039 records the same `unknown`-value issue at level C and in the `acceptance` check, outside this task’s scope.
- The builder run record `process/output/tasks/T-026/runs/T-026-builder-5.md` is not committed; the role says it is run-role’s file.

Claims a reviewer should verify: None stated without an evidence path.
