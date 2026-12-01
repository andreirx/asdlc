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
