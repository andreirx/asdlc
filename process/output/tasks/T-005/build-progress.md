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

## Round 2, purpose implement (run T-005-builder-2, 2026-12-01)

Baseline: `ac6d55f`. Pre-existing tree change, not mine: `tasks/T-005/runs/T-005-builder-2.md` (run-role).

Change, LLR-027: in `process/prompts/roles/manager.md`, a new section `## Around each role run` after
`## Each session`, eight list items in the LLR's order (F-027 items 1, 2, 3, 4, 6, 8, 12, 13), each one or two
sentences; step 4's bookkeeper command becomes `asdlc run-role --role bookkeeper --task <T-###> --run <runId>`, the
form of item 6. `template/process/prompts/roles/manager.md` is a copy of the file. Nothing else changed.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| The two copies are identical | `diff process/prompts/roles/manager.md template/process/prompts/roles/manager.md`; `shasum -a 256` of both | no output, exit 0; one digest | no output, exit 0; both `3d42e173…13bd10` | EXECUTED | `process/verification/outputs/T-005/implement-check.txt` |
| The diff is the section and the step-4 line only | `git diff --stat`; `git diff -U0` on the manager prompt | two files; per file one changed line (17) and one added block | 2 files, 28 +/1 − each; hunks at line 17 and the added lines 30–55 | EXECUTED | `process/verification/outputs/T-005/implement-check.txt` |
| Eight items in the section | `awk` count of list items under `## Around each role run` | 8 | 8 | EXECUTED | `process/verification/outputs/T-005/implement-check.txt` |
| Each item against F-027 and the LLR | reading of lines 32–54 against LLR-027 items 1–8 and the evidence in `specify-baseline.txt` | each point present, as practised | 1 purposes by state; 2 `State:` and log line; 3 manager commits and messages; 4 evidence finding with existing file; 5 `S-<date>-manager.md` with `Task:`; 6 `asdlc <command>` and the bookkeeper form; 7 `Tests:` then `asdlc trace`; 8 `Ended:`, `lock status`, past the limit not stopped | INFERRED (inspection) | `process/verification/outputs/T-005/implement-check.txt` (the diff) |
| The counterexample terms are now present | `grep -n -E "purpose\|State:\|Tests:\|Ended:\|lock status\|--task\|manager records"` | lines in the new section and line 17 | lines 17, 32–36, 40–41, 50–53 | EXECUTED | `process/verification/outputs/T-005/implement-check.txt` |
| doctor's prompt digests | `npx tsx src/cli/asdlc.ts doctor` | — | `gap 1 of 11 prompts differ from their recorded digests`: `manager.md`, whose `process/VERSION` digest is the baseline file's (`9d2928…`) | EXECUTED | `process/verification/outputs/T-005/implement-check.txt` |

Tests: none, as the task states. `npm test` not run: no code changed.

Open point for the manager: `process/VERSION` records the baseline digest of `manager.md`, so `doctor` reports one
prompt as differing (a gap, never a failure). `VERSION` is not in this task's Files; earlier prompt edits updated it in
the manager's commit (b5275a1, 70f2ba3). The new line is
`3d42e173b9d2cc9e527d29209a95e9a519900545953ac6bac7c903b21913bd10  process/prompts/roles/manager.md`.

Widest new line: 121 characters (item 1's third line); the file's lines before the change reach 118.

Correction, 2026-12-01 (same run): the line above is wrong about the baseline. The baseline file's widest line is 239
characters (a table row); its prose lines reach 118. The new section's lines reach 121 (lines 33 and 34). EXECUTED,
`process/verification/outputs/T-005/implement-line-width.txt`.
