Task: T-009

What was done: The reviewer re-read the task context and inspected the changed run-stop and lock-renewal behavior. The reviewer reproduced the stop race with in-memory records and injected signal behavior, checked lock takeover behavior, and reviewed existing test and end-to-end evidence. The review record is `process/verification/reviews/R-T-009-2.md`.

Checks the role says it ran:
- In-memory stop checks: output-before-signal order; recorded cancellation exits 0; normal completion while `stop` waits exits 1. The process-exits-before-signal case threw instead of reporting the available outcome. No separate evidence file is named.
- In-memory lock check: an expired lock with a live PID returned `expired-but-running`. No separate evidence file is named.
- `npm run typecheck`: exited 0. No stored output path is named.
- Source inspection: checked notice refresh, adapter timeout arming, the Claude stall watchdog, lock-renewal settlement, and the task-start source diff. The review record contains the inspection results.
- Builder suite and end-to-end checks: the reviewer reports that `process/verification/outputs/T-009/revise1-npm-test.txt` records 282 passing tests in 27 suites, and `process/verification/outputs/T-009/revise1-e2e-stop.txt` records the live notice, cancellation outcome, provider exit, and no remaining locks. The reviewer did not rerun these filesystem-writing tests.

Open items and stop conditions:
- “Report the record when the process exits between the liveness check and the signal.”
- “Remove the incorrect takeover advice from the renewal warning.”
- “The manager’s deferred items are not conditions of this re-review.”
- The reviewer records `Result: revise`.

Claims a reviewer should verify:
- The transcript states that orientation reported no `T-009-impact.md`; the review record says there were no numbered impact items to assess.
- The reviewer states that the `src/` tree matches `53c357c` and that the task-start diff has no change under `process/input/`. No separate evidence file is named for these checks.

The attempted bookkeeper orientation command failed with `listen EPERM` from `tsx`; no repository changes were made.
