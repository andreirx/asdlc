Task: T-036

What was done: The run appended a dated correction to `process/output/llr/LLR-047.md` and updated `process/output/tasks/T-036/build-progress.md`. It committed those changes as `b736697`. The correction replaces P-1’s promise of an exact earlier selection with a statement that the commands show what git selects for `Files` paths as written. It also states that `orient` uses `inFilesScope` for its empty-change and digest decisions, and that unusual path spellings can cause the selections to differ. No oracle was added for those spellings. The run left the existing text above the correction unchanged and left the untracked run record for the runner.

Checks the role says it ran: No check was run. The report says the correction changes no measured fact. It cites unchanged evidence at `process/verification/outputs/T-036/specify-baseline.txt` §4.

Open items, stop conditions and DECISION_REQUIRED blocks, quoted: “Next: the requirements verifier re-checks LLR-047; then the builder runs with purpose design.”
