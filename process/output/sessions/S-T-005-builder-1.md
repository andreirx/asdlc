Task: T-005

What was done: The builder wrote `LLR-027.md`, `build-progress.md`, and `specify-baseline.txt`, then committed them as `9e45d06`. The builder did not change the manager prompt in this specify round. It reported that `status.md` and `runs/` changes from `run-role` remain uncommitted.

Checks the builder says it ran: The manager prompt copies matched; the eight F-027 points were absent from the prompt; run purposes in T-008, T-009, T-014, and T-020 matched the reported pattern; T-020 manager-record commits followed the reported pattern; status logs placed the “Tests line” note at `built → reviewed`; and CLI usage showed the reported `--task` and lock-status behavior. The builder names `process/verification/outputs/T-005/specify-baseline.txt` as evidence. No tests were run.

Open items and stop conditions, quoted:
- “Step 4 fix is outside the new section. F-027 item 8 names this exact line, and without the fix the prompt gives two different forms of the same command.”
- “Item 1 covers level C only. That is the only level any run has used so far; the item points to `PROCESS.md` §5 for the other levels.”
- “Item 5 sets a rule where past sessions differed. The first session put its 2026-12-01 entries into `S-2026-11-30-manager.md`. The rule says one file per session, named by the day it starts, with a `Task:` line that `orient` reads.”
- “No decision is needed from a human.”

Claims for a reviewer to verify: The builder says it committed the three named files, left `status.md` and `runs/` uncommitted, and ran the listed checks with the stated results.
