Task: T-027

What was done: The builder corrected the requirements after finding REQ-1 in `process/verification/reviews/V-req-T-027-1.md`. It appended dated corrections to LLR-051, LLR-052, and LLR-053. The corrections require an `unknown` result, rather than a claim of absence, when an unread fact could contain a trace link. It also appended a round-two report to `process/output/tasks/T-027/build-progress.md` and a note to `process/output/ledger/src.md`. The builder committed these changes as `d83e4f3`. The run record is `process/output/tasks/T-027/runs/T-027-builder-2.md`; it was left uncommitted.

Checks the builder reported: No command was needed for this requirements-only correction. `npm test` and `npm run typecheck` were not run because no source changed.

Open items and stop conditions: “No `DECISION_REQUIRED`.”

Claims for reviewer verification: The run transcript reports that the corrections were committed as `d83e4f3` and that the run record remains uncommitted.
