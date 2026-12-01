Task: T-026

What was done: The builder made two corrections from review R-T-026-2: unreadable run records now make the independence check `unknown` when no readable record placed the review, and unreadable builder `Conversation` fields are listed on that path. The builder added tests, updated the design note, build-progress report, and ledger, then committed the changes as `1444b8e`.

Checks the role says it ran:
- The two correction tests failed on round 5’s code; eight earlier tests passed. Evidence: `process/verification/outputs/T-026/revise-2-baseline.txt`.
- Full test suite: 34 suites, 512 tests passed. Evidence: `process/verification/outputs/T-026/revise-2-test-full.txt`.
- Typecheck passed. Evidence: `process/verification/outputs/T-026/revise-2-typecheck.txt`.
- Live gate checks for T-023, T-024, T-025, T-035, T-036, and T-026; T-026 was not evaluated. Evidence: `process/verification/outputs/T-026/revise-2-live-gate.txt`.
- T-036 unreadable-review reproduction with `--enforce`: the role reports `unknown`, the file listed once, no finding, and exit 0. Evidence: `process/verification/outputs/T-026/revise-2-live-gate.txt`.

Open items, stop conditions and DECISION_REQUIRED blocks:
- Changed-line coverage was not run; the role reports that no coverage tool exists yet (T-028).
- The `chmod 000` tests assume the suite does not run as root; F-039 is in T-031.
- The builder states: “No decision is needed from you.”

Claims a reviewer should verify:
- The run record `process/output/tasks/T-026/runs/T-026-builder-6.md` is not committed; the builder says it is the run-role’s file.
