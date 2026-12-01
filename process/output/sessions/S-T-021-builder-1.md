Task: T-021

What was done: The run record is `process/output/tasks/T-021/runs/T-021-builder-1.md`; it holds the context accounting. The role was builder, provider claude, model claude-opus-5-5. The run started 2026-12-01T12:34:09.349Z, ended 2026-12-01T12:35:43.479Z, and completed.

The builder wrote `process/output/llr/LLR-028.md`, `process/output/llr/LLR-029.md`, and `process/output/tasks/T-021/build-progress.md`. The LLRs specify how the gate reads evidence paths from a claim’s block and recognizes backticked `outputs/<T>/name.txt` paths. The implementation is deferred until after review.

Checks the builder says it ran: none. Tests, typecheck, and gate were not run because no code changed. The builder reported reading the gate records, task reports, source, and related process files. Seven commands were recorded. Commit `d993954` was reported.

Open items and stop conditions: The builder asked the reviewer to consider the accepted limit that claims in one item or paragraph share that block’s outputs. No `DECISION_REQUIRED` block was reported.

Claims a reviewer should verify: The transcript reports the three files as edited and says commit `d993954` contains them.
