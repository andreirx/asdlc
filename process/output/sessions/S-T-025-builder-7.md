Task: T-025

What was done: The builder changed `src/tools/run-role.ts` so reviewer launches stop when the impact set cannot be refreshed. The builder added a test for a refused refresh and documented the change in LLR-044, DDD-002, the source ledger, and the task build report. The builder reported that the gate’s unreadable-impact-file behavior was already present and made no change to it. The builder committed the code as `67d9862` and the records and stored outputs as `077a7dc`.

Checks the role says it ran:
- `npm test`: 32 suites and 412 tests passed, exit 0. Evidence: `process/verification/outputs/T-025/npm-test-revise2.txt`.
- `npm run typecheck`: exit 0. Evidence: `process/verification/outputs/T-025/typecheck-revise2.txt`.
- The new refused-refresh test was run with the correction removed and failed, then passed after restoration. The failure output was not stored.
- The builder reported that the gate’s evidence and input checks passed in a temporary clone. The command output was not stored.
- The builder inspected the unchanged code path for a published `Items: unknown` impact set. No test was run for that path.
- The live gate for T-025 at `built` and a live launch with a refused destination were not run.

Open items and stop conditions: “Changes 2 and 3 of R-T-025-2 (link-resolved checks on more read paths, hard-linked destinations) are not part of this task; the manager filed them as F-034.” “Next: the re-review, which confirms these two points.”
