Task: T-010

What was done: The builder wrote LLR-018, appended a dated correction to LLR-017, created finding F-021, and recorded candidate comparison evidence at `process/verification/outputs/T-010/specify-recorded-candidates.txt`. The builder committed these changes as `3fbcd28`.

Checks the builder says it ran: Candidate comparison for T-003, T-004, and T-007; evidence is `process/verification/outputs/T-010/specify-recorded-candidates.txt`. No tests were run because no code changed.

Open items and decision required:
- F-021: T-003’s and T-004’s approved reviews remain stale under T-010. The builder recommends an owner’s merge decision with a `reviewed:review` waiver for those tasks; the other options are to compare only the content digest for tasks without `Start commit`, or review both tasks again against today’s tree.
- The builder says `process/input/human-2026-11-30-17-49.txt` (“approve T-007”) appeared during the run and was not touched or committed.
- The builder says run-role’s `status.md` and `runs/` changes remain uncommitted.
