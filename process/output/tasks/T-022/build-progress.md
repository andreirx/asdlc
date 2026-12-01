# T-022 — test report

## Run T-022-builder-1 (purpose specify), 2026-12-01

Baseline: HEAD 8f94090. Pre-existing changes, not mine: `process/output/tasks/T-022/status.md` (modified by
run-role), `process/output/tasks/T-022/runs/` (the run record).

Deliverable of this run (level C, a brief LLR; no product file changed): `process/output/llr/LLR-030.md` (the
template's `AGENTS.md` replaces the `npm run asdlc -- orient …` parenthesis with a pointer to
`process/tools/README.md`, which every target already has). Implementation comes after its review.

Checks:

1. Baseline install. EXECUTED. Command: `npm run asdlc -- init <tmp>` into a fresh `git init` directory
   `/tmp/T-022-baseline-*` (removed afterwards), then `grep -rn 'npm run'` over the target, `test -f
   <target>/process/tools/README.md`, `wc -l <target>/AGENTS.md`. Expected (the defect of F-025): the target's
   `AGENTS.md` names `npm run asdlc -- orient`. Actual: `init` exit 0, 38 files installed; `AGENTS.md:11` holds
   `npm run asdlc -- orient …`; `process/tools/README.md` exists (exit 0); `AGENTS.md` is 64 lines. Output:
   `process/verification/outputs/T-022/specify-baseline.txt`. This is LLR-030's counterexample.

Observations behind the LLR (OBSERVED, read from source; no output stored):

- `diff AGENTS.md template/AGENTS.md`: the two files are identical today.
- `src/tools/init.ts` line 33: `AGENTS.md` is `OWNER_OWNED`; an existing target's copy is kept unless `--force`.
- `grep -rn "npm run asdlc\|in this repository" src`: no test reads AGENTS.md's parenthesis.
- `package.json`: `bin` `asdlc` → `dist/cli/asdlc.js`; the `asdlc` npm script exists only here.

Same class, outside T-022's Files: `template/process/tools/README.md` line 17 (`npm run <name> --` for lexmap,
lexmap-eval, transcript, view) — filed as `process/output/findings/F-028.md` with the class rule and a proposed fix.

Open points for the reviewer and the manager:
- The task's exit reads "the text of a freshly installed target names no command that does not exist there"; its
  Files list only `template/AGENTS.md`. LLR-030 keeps to the Files; F-028 lists the one other instance found.
- `README.md` line 137 (Limits) names T-022; it becomes stale when LLR-030 is implemented.

NOT RUN: tests, typecheck, gate — no code changed in this run.

## Run T-022-builder-2 (purpose implement), 2026-12-01

Baseline: HEAD c93843f. Pre-existing change, not mine: `process/output/tasks/T-022/runs/T-022-builder-2.md` (the run
record). Contract: LLR-030; F-028's line, added to the task by the manager (task.md, 2026-12-01).

Changes:
- `template/AGENTS.md` lines 10–11 (LLR-030): the parenthesis "(in this repository: `npm run asdlc -- orient …`)" is
  replaced by "(`process/tools/README.md` says how `asdlc` is installed and called)". The sentence is wrapped after
  the command, so the file is 65 lines (was 64). asdlc's own `AGENTS.md` is not changed.
- `template/process/tools/README.md` line 17 and `process/tools/README.md` line 17 (F-028, the task's added line):
  "carried from agent-manager (`npm run <name> --`)" becomes "carried from agent-manager; run in the asdlc checkout as
  `npm run <name> --`". The two files were identical before (`diff` printed nothing) and are identical after.

The rule that closes the class (F-025, F-028), also in `process/output/ledger/template.md`: text that `init` installs
names a command only in a form that works in the target, or says that the form is the asdlc repository's.

Checks:

1. Install, end to end (LLR-030 oracle 1). EXECUTED. `npm run asdlc -- init` into a fresh `git init` directory
   `/tmp/T-022-install-*` (removed afterwards); then `grep -n 'npm run' <target>/AGENTS.md`, `grep -n
   'process/tools/README.md' <target>/AGENTS.md`, `test -f <target>/process/tools/README.md`, `grep -rn 'npm run'`
   over the target, `npm run asdlc -- doctor <target>`. Expected: no `npm run` in `AGENTS.md` (exit 1); the pointer on
   one line; the file exists; every other `npm run` names the asdlc checkout or the asdlc repository; doctor reports
   AGENTS.md at most 120 lines. Actual: `init` exit 0, 38 files; grep exit 1; pointer at line 11; file exists (exit
   0); the four `npm run` lines are `process/tools/README.md` 5, 6, 7 (unchanged, each names the asdlc checkout or
   repository) and 17 (now "run in the asdlc checkout as `npm run <name> --`"); doctor: "ok AGENTS.md is 65 lines
   (limit 120)", 4 gaps for the skeleton input files (expected), exit 0. PASS. Output:
   `process/verification/outputs/T-022/implement-install.txt`. Counterexample before the change:
   `process/verification/outputs/T-022/specify-baseline.txt` (line 11 held `npm run asdlc -- orient …`; line 17 held
   the bare `npm run <name> --`).
2. Scope (LLR-030 oracle 2). OBSERVED by `git diff --stat` and `diff AGENTS.md template/AGENTS.md`: the product files
   changed are the three the task names; `AGENTS.md` and `template/AGENTS.md` differ only at lines 10–11. PASS.
3. Typecheck. EXECUTED. `npm run typecheck`. Expected exit 0. Actual exit 0. PASS. Output:
   `process/verification/outputs/T-022/implement-typecheck.txt`.
4. Tests (LLR-030 oracle 3, preservation). EXECUTED. `npm test`. Expected: all pass. Actual: 27 suites, 306 tests
   passed, exit 0. PASS. Output: `process/verification/outputs/T-022/implement-test.txt`.

NOT RUN: `input/procedure.md` test phase — this repository's `procedure.md` is still the skeleton (no command
defined); `npm test` and `npm run typecheck` stand for it, as in earlier tasks. Gate: the manager's step.

For the manager: `README.md` line 137 (Limits) names T-022 and is no longer true after this change; `README.md` is not
in T-022's Files. F-028's status line is the manager's to close.
