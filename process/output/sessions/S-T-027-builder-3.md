Task: T-027

What was done: The run read the design-note format and relevant source and tests, then wrote `process/output/design/DDD-007-trace-b-a.md` with eight design decisions. It checked the note’s factual claims against source, corrected wording, recorded a design probe, appended a build-progress report and ledger entry, then committed those changes as `9f81947`. No source, test, or prompt changed. The run record `process/output/tasks/T-027/runs/T-027-builder-3.md` was left uncommitted for the manager.

Checks the run says it ran:
- A bash probe checked whether each LLR for accepted level-B tasks was named by a changed source file. It reports every LLR was named. Evidence: `process/verification/outputs/T-027/design-probe.txt` §1.
- It checked the states of 14 level-B tasks without a start commit. All were `proposed`. Evidence: `process/verification/outputs/T-027/design-probe.txt` §4.
- It searched `src/` for `traceLinks` and `renderTrace` users. It found `src/tools/gate.ts` and `src/core/gate.ts`. Evidence: `process/verification/outputs/T-027/design-probe.txt` §5.
- It counted 30 `setStatus` calls at level B or A in `src/tools/gate.test.ts`. Evidence: `process/verification/outputs/T-027/design-probe.txt` §6.
- The initial §1 probe under zsh printed `NONE`; the run says zsh did not split the unquoted `$files` variable. It reran the probe under bash. The stored probe contains the bash run only.
- `npm test` and `npm run typecheck` were not run because no source changed.

Open items and stop conditions: `task.md` still needs a `Tests` line listing `src/core/trace.test.ts src/tools/trace.test.ts src/tools/gate.test.ts`. No `DECISION_REQUIRED` block was reported.
