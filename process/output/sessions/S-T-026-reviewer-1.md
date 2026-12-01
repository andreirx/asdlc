Task: T-026

What was done: The reviewer inspected the candidate diff, task records, requirements, design, tests, and impact set. The reviewer traced `gatherFacts → evaluateGate` and ran read-only checks. The review result was **revise**, with three required changes: preserve unreadable run evidence so independence is not certified from incomplete history; treat explicit `unknown` roles or decision rules as unknown; and report unreadable evidence even when other facts decide the result.

Checks the reviewer says it ran:
- `npm run -s typecheck` — exited 0.
- Read-only `gatherFacts → evaluateGate` checks — independence was `pass` for T-023, T-024, T-025, T-035, and T-036; T-026 was `not evaluated`.
- In-memory fault and input checks reproduced the reported evidence-handling cases.
- Stored builder evidence: `process/verification/outputs/T-026/baseline-new-tests-fail.txt`, `process/verification/outputs/T-026/test-full.txt`, and `process/verification/outputs/T-026/live-gate.txt`.

Open items and limitations: The review says changed-line coverage is unverified and T-026’s trace check reports `Tests could not be read`. The reviewer did not rerun the write-based suite or CLI in the read-only checkout. The review’s three required changes remain open.

Claims for a reviewer to verify: None stated.
