Task: T-036

Run record: `process/output/tasks/T-036/runs/T-036-builder-1.md`. Role: builder; provider: claude; model: claude-opus-5-5. Started 2026-12-01T16:35:17.123Z, ended 2026-12-01T16:40:12.587Z; ended completed.

What was done: The builder inspected task and process records, source, tests, and git pathspec behavior. They measured T-024’s reviewer pack before the change and stored the measurement and supporting checks in `process/verification/outputs/T-036/specify-baseline.txt`. They wrote `process/output/llr/LLR-047.md` and `process/output/findings/F-037.md`, updated `process/output/tasks/T-036/build-progress.md`, and added an entry to `process/output/ledger/src.md`. They committed these files as `9f7a2e7`. The builder reported that no code, tests, or prompts changed and that `status.md` and `runs/` were left uncommitted.

Checks the builder says they ran:
- Measured the T-024 reviewer pack before the change: 412,353 bytes; the `diff` item was 252,884 bytes. Evidence: `process/verification/outputs/T-036/specify-baseline.txt` §2–§3.
- Tested git literal pathspec behavior in a temporary repository against `inFilesScope`, including case sensitivity and out-of-repository paths. Evidence: `process/verification/outputs/T-036/specify-baseline.txt` §4.
- Searched for roles and tests that use the `diff` item. Evidence: `process/verification/outputs/T-036/specify-baseline.txt` §5–§6.

Open item, quoted: “`DECISION_REQUIRED (manager): F-037. Add src/tools/run-role.test.ts to T-036's Files before the build, or the suite cannot pass within the task's scope.”

Claims for reviewer verification: The builder reported the commit and changed-file list; the run record transcript shows the commit command but does not show its output. The builder reported that only the reviewer’s pack holds the `diff` item and that the measured values and pathspec findings are in the cited baseline sections.
