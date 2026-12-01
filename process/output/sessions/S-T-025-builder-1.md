Task: T-025

What was done: The builder read the project and task materials, inspected the gate, orient, lexmap, trace, and dependency-graph code, and recorded baseline facts in `process/verification/outputs/T-025/specify-baseline.txt`. The builder wrote LLR-041 through LLR-045 and finding F-032, corrected LLR-044 after checking `run-role`, updated `process/output/ledger/src.md`, and wrote the test report at `process/output/tasks/T-025/build-progress.md`. The builder committed these changes as `0144f67`. No code changed and no tests ran. The design note and implementation remain to be done after req-verifier review.

Checks the role says it ran: Baseline inspection was recorded in `process/verification/outputs/T-025/specify-baseline.txt`. `npm test` and `npm run typecheck` were not run because no code changed.

Open items and stop conditions:

```
DECISION_REQUIRED
1. Once the check lands, 13 accepted tasks get a blocking `T-<n>:impact set` finding: T-002, 004, 005, 007, 008, 009, 010, 013, 014, 020, 021, 022, 023. Their reviews were never checked against an impact set, because none existed.
   Options: (a) leave them reported; the bootstrap acceptance (DEC-012) covers these tasks and T-034 comes back to them. (b) Thirteen owner waivers, one per task. (c) A small gate change so one waiver can list several findings.
   Recommendation: (a) now; (c) as its own task if you want the gate outputs clean.
2. PROCESS.md §2 needs a row for the impact file's keys (`Candidate`, `Items`), in both process/PROCESS.md and template/process/PROCESS.md. Both are outside this task's files, so the manager adds the row.
3. HLR-000 says the review must address "every impact-set item", and the lexmap hints are part of the set. LLR-043 makes the whole hints section one item rather than one item per row (up to 44 rows).
   Recommendation: one item. If you overrule it, LLR-043 gets a correction.
```
