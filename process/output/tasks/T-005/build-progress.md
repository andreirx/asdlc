# T-005 — build progress

## Round 1, purpose specify (run T-005-builder-1, 2026-12-01)

Baseline: `7946b15` (status.md `Start commit`). Pre-existing tree changes, not mine: `tasks/T-005/status.md` (the
`Start commit` line) and `tasks/T-005/runs/` (written by run-role).

Deliverable: `process/output/llr/LLR-027.md`, the brief rule of level C for this task: one section of eight items in
the manager prompt (F-027 items 1, 2, 3, 4, 6, 8, 12, 13), the `--task` correction of step 4, both copies identical.
No prompt changed in this round; the change follows the LLR's review.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| The two copies are identical today | `diff process/prompts/roles/manager.md template/process/prompts/roles/manager.md` | no output, exit 0 | no output, exit 0 | EXECUTED | `process/verification/outputs/T-005/specify-baseline.txt` |
| Today's prompt states none of the eight points | `grep -n -E "purpose\|State:\|commit\|Tests\|Ended\|lock status\|--task\|S-<date>"` on the manager prompt | no line on purposes, `State:`, manager commits, `Tests`, `Ended`, `lock status`, `--task` | four lines: the session summary name (step 6) and three about commits of proposals and input corrections; none of the eight points | EXECUTED | `process/verification/outputs/T-005/specify-baseline.txt` |
| Purpose by state, as practised | `grep -m1 -o "purpose [a-z-]*"` on the builder and reviewer run records of T-008, T-009, T-014, T-020 | specify, implement, revise; first review none; re-review after revise | as expected, 22 records | EXECUTED | `process/verification/outputs/T-005/specify-baseline.txt` |
| Manager commit messages, as practised | `git log --format="%h %s" \| grep "T-020 manager records"` | one commit per role run and one per bookkeeper summary | 8 commits, in that pattern | EXECUTED | `process/verification/outputs/T-005/specify-baseline.txt` |
| `Tests` line added at `built → reviewed` | `grep -n "Tests line"` on the status logs of T-008, T-009, T-020 | the `built → reviewed` line of each | as expected | EXECUTED | `process/verification/outputs/T-005/specify-baseline.txt` |
| Command forms for items 6 and 8 | `npx tsx src/cli/asdlc.ts` (usage), lines for `run-role`, `lock`, the time limit, purposes | `--task` required by run-role; `lock status <runId>` reports the newest activity; a run past its limit is not stopped | as expected | EXECUTED | `process/verification/outputs/T-005/specify-baseline.txt` |

Tests: none written; the task states the check is a reading against F-027's eight points.

Open points for the reviewer of LLR-027:
- The step-4 correction (`--task`) is outside the new section. It is F-027 item 8 itself ("step 4 of `manager.md`
  omits `--task`"); without it the prompt gives two forms of one command.
- Item 1 states level C only, as practised; the other levels refer to `PROCESS.md` §5, which no run has practised.
- Item 5 (session summary) states a rule where practice varied (the 2026-12-01 entries of the first session were
  appended to `S-2026-11-30-manager.md`): one file per session, named by its start date, `Task:` naming the task in
  progress — the form `orient`'s `summary` selector reads (`src/tools/orient.ts`, line 199).
