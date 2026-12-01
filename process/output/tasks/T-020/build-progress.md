# T-020 — build progress

## Round 1, purpose specify (run T-020-builder-1, 2026-12-01)

Baseline: `70f2ba3` (status.md `Start commit`). Pre-existing tree changes, not mine: `tasks/T-020/status.md` (the
`Start commit` line) and `tasks/T-020/runs/` (written by run-role).

Deliverable: `process/output/llr/LLR-025.md`, the one rule of level C for this task. No code changed; implementation
follows the LLR's review.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| The short form is on T-009's report and every file it names exists | `grep` of `` `…/ `` on `tasks/T-009/build-progress.md`; `test -f` of each name under `outputs/T-009/` | 13 EXECUTED lines (77–81, 115–117, 150–152, 175–176); every name exists | as expected: 13 distinct `.txt` names, 13 exist, 0 missing | EXECUTED | `process/verification/outputs/T-020/specify-baseline.txt` |
| The gate lists those lines as unevidenced | read of the committed `process/verification/gate/T-009.md` | the 13 lines among the `evidence` findings | lines 77–81, 115–117, 150–152, 175–176 listed, unwaived; 27, 28, 75 waived | OBSERVED | `process/verification/outputs/T-020/specify-baseline.txt` |
| The reader's two forms today | `sed -n 175,192p src/core/gate.ts` | full path, backticked bare `name.txt` | `FULL_PATH`, `BARE_TXT` only | OBSERVED | `process/verification/outputs/T-020/specify-baseline.txt` |

Not run: `asdlc gate T-009` (it rewrites the committed `verification/gate/T-009.md`; the LLR's live oracle runs it in
the implement round). Tests: none written in this round.

Open point for the reviewer of LLR-025: the rule reads `…/name.txt` only, not `…/folder/name.txt`, as F-024 asks;
no line of T-009's report uses the folder form.
