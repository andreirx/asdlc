# T-021 — test report

## Run T-021-builder-1 (purpose specify), 2026-12-01

Baseline: HEAD deea68e. Pre-existing changes, not mine: `process/output/tasks/T-021/status.md` (modified by
run-role), `process/output/tasks/T-021/runs/` (the run record).

Deliverable of this run (level C, brief LLRs; no code): `process/output/llr/LLR-028.md` (a claim's evidence is read
from its whole list item or paragraph; a table row stays its own block) and `process/output/llr/LLR-029.md`
(a backticked `outputs/<T>/name.txt` is read as `process/verification/outputs/<T>/name.txt`). Implementation comes
after their review.

Observations behind the LLRs (OBSERVED: read from the records, no command output stored; nothing was executed):

- `process/verification/gate/T-014.md` lines 13 and 24–26: `evidence:line-35`, `-51`, `-60`. In
  `process/output/tasks/T-014/build-progress.md`, item 1 is lines 35–50 with its full path on line 48; item 2 is
  lines 51–54 with `` `outputs/T-014/usage.txt` `` on line 54; item 4 names `` `outputs/T-014/limits-task-states.txt` ``
  on line 60 itself.
- `process/verification/gate/T-005.md` lines 13 and 24: `evidence:line-59`. In
  `process/output/tasks/T-005/build-progress.md`, the paragraph is lines 58–60 and line 60 holds the full path.
- `src/core/gate.ts` lines 287–289: the check takes `lineEvidence` of the EXECUTED line only; lines 178 and 184–188:
  the forms read today (full path, `BARE_TXT`).

Open point for the reviewer: LLR-028 accepts that two EXECUTED claims in one item or paragraph share its outputs
(stated in the LLR as a limit). A stricter rule (evidence only after the word, up to the next claim) was not chosen:
T-005's line 59 needs the following line, and nothing in F-026 asks to split a paragraph between claims.

NOT RUN: tests, typecheck, gate — no code changed in this run.
