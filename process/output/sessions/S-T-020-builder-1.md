Task: T-020

What was done: The builder wrote LLR-025 and the task’s test report, stored baseline evidence, and stopped before implementation because the requirement had not been reviewed. The builder committed these three files in commit `cb149af`.

Checks the role says it ran:
- Confirmed that 13 short-form `.txt` names in T-009’s report exist under `process/verification/outputs/T-009/`. Result: all exist. Evidence: `process/verification/outputs/T-020/specify-baseline.txt`.
- Observed that the committed T-009 gate result lists those 13 lines as unwaived evidence findings. Evidence: same file.
- Observed that `src/core/gate.ts:175-188` reads only `FULL_PATH` and `BARE_TXT`. Evidence: same file.
- Did not run `asdlc gate T-009`; the builder says it rewrites the committed gate result and is for the implement round.

Open items, stop conditions and DECISION_REQUIRED blocks, quoted:
- “no code changed and no tests were written.”
- “implementation waits until it has been reviewed.”
- “Uncommitted files: I left `tasks/T-020/status.md` (the `Start commit` line) and `tasks/T-020/runs/` uncommitted.”

Claims a reviewer should verify: None stated.
