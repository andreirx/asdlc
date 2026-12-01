Task: T-024

What was done: The run record is `process/.local/transcripts/T-024-builder-4.md`. The role was builder; the provider was claude; the model was claude-opus-5-5. The run started at 2026-12-01T15:20:06.789Z, ended at 2026-12-01T15:21:14.221Z, and completed. The transcript lists six commands. The builder appended corrections for REQ-6 to LLR-038, LLR-039, and LLR-040; added a build-progress entry, a ledger entry, and stored facts; then committed them as `6abc6a8`.

Checks the role says it ran:
- The live `levels.md` facts check: both copies contain only `- (paths)` under `irreversible:`, and no task has `Files: .`. Result: no task matches rule 1. Evidence: `process/verification/outputs/T-024/specify-r4-facts.txt`.
- `npm test` and `npm run typecheck`: not run because no code changed.

Open items, stop conditions and DECISION_REQUIRED blocks:
- “Confirming verification: the req-verifier runs next.”
- “Design note and code: both come after that verification.”
- “The run record: `runs/T-024-builder-4.md` belongs to run-role, so I did not commit it.”
- No decision is needed from a human.

Claims a reviewer should verify: The transcript says the commit is `6abc6a8`; it does not provide a separate check of the final repository state.
