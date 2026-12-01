# T-014 — build progress

## 2026-12-01, run T-014-builder-1 (purpose specify)

Level C: the deliverable of this run is the brief LLR, `process/output/llr/LLR-026.md`. `README.md` is not changed;
it is written after the LLR is reviewed.

What the LLR rests on (INSPECTION; no command was run against code):

- `README.md` today: twelve lines, status as of 2026-11-29, no install, no mode, no limit.
- `package.json`: `private: true`, `engines.node >=20`, `bin.asdlc = dist/cli/asdlc.js`, script `asdlc` (tsx). So
  install is from a clone, not from a registry.
- `src/cli/asdlc.ts`: the usage text (init, doctor, orient, run-role, stop, lock, gate, trace) and the four provider
  adapters (claude, codex, antigravity, copilot).
- `src/tools/init.ts`: what `init` keeps and refreshes, and the "Next: fill process/input/ …" line it prints.
- `process/PROCESS.md` §6: the two modes.
- Task states at this run's start commit 8968cd8: not accepted are T-005, T-006, T-011, T-014, T-015, T-016, T-017,
  T-018 (proposed) and T-012 (built). T-018 says pull mode "was never run" and nothing lists ready tasks.
- T-014 depends on T-005 (proposed). The LLR does not wait on it: the limits are read at the implementing commit.

Checks: none run (no code or README changed in this run).

## 2026-12-01, run T-014-builder-2 (purpose implement)

Baseline: start commit 8968cd8; HEAD at run start ca04385. Pre-existing untracked file, not mine:
`process/output/tasks/T-014/runs/T-014-builder-2.md` (the runner's run record). README commits: 839c3d8, then
78e770d (the refresh sentence made exact after the first end-to-end run showed 26 refreshed files, folder READMEs
included). Implementing commit for every check below: 78e770da3b8a2416d1c048fab82e2c61b983a0da.

`README.md` replaced (LLR-026): opening (what asdlc gives, `docs/VISION.md`, agent-manager, license, kept), then
Install, Directed mode, Pull mode, Limits. Rules are referred to `PROCESS.md` / `AGENTS.md`, not copied.

### Checks

1. Install, end to end. EXECUTED. `bash <script> <repo>` (script in a temporary `T-014-script-*` folder, deleted),
   which clones the repository at the implementing commit into a temporary `T-014-install-*` root, runs `npm ci`,
   `npm run build`, the README's alias line, `asdlc` with no arguments, `asdlc init <target>` and
   `asdlc doctor <target>` on a fresh `git init` target, then `init` again after changing the target's `AGENTS.md`.
   Expected: each step exit 0; `init` reports the installed tree; `doctor` reports, gaps for the unfilled inputs,
   exit 0; the second `init` keeps the owner's files. Actual: clone, `npm ci`, `npm run build` exit 0; `init`
   installed 38 files, exit 0; `doctor` 10 ok, 4 gaps (hlr, conception.md, assignments.md, procedure.md still the
   skeleton), "4 gaps — reported, nothing stops.", exit 0; second `init`: refreshed 26, kept 11 (AGENTS.md,
   docs/VISION.md, process/input/…), the added line still in AGENTS.md. PASS. One substitution, stated in the output:
   the clone source is the local repository, not github.com (the commit is not pushed).
   Also in the same output, the mode parts' commands in the target: `orient` exit 0, `lock status` exit 0
   ("free"), `run-role --dry-run` exit 0 ("Not launched … no task record"), `gate` and `trace` exit 2 with
   "no task record" — expected, the fresh target has no task. Temporary root deleted (last line of the output).
   Evidence: `process/verification/outputs/T-014/install-end-to-end.txt`.
   A first run of the same steps under zsh did not capture the exit codes of piped steps (`PIPESTATUS` is bash);
   it was replaced by this bash run, not kept as evidence.
2. Commands. EXECUTED (grep of README.md against the usage text). Every `asdlc <command>` in the README (init,
   doctor, orient, run-role, gate, trace, stop, lock take, lock status) and every flag (--force, --fresh, --owner,
   --purpose, --role, --run, --task) is in the usage text. One match, "asdlc gives a repository", is the opening
   sentence, not a command. PASS. Evidence: `outputs/T-014/usage.txt`, `outputs/T-014/commands-in-usage.txt`.
3. Modes. INSPECTION against PROCESS.md §6. Directed: a human starts the manager session; it reads AGENTS.md,
   runs orient, launches one role at a time with run-role, reads gate after each, decides transitions; the human
   gives the level's decisions (C: merge). Pull: picks a ready task, takes the lock, carries it through as a
   manager would, never its own reviewer; the part says pull mode has not been run (T-018) and no command lists
   ready tasks. No record shows a pull-mode run. PASS.
4. Limits. EXECUTED (task states) + INSPECTION. `outputs/T-014/limits-task-states.txt` lists every task with its
   State at the implementing commit and whether the README names it. Not accepted: T-005, T-006, T-011, T-012,
   T-014, T-015, T-016, T-017, T-018, T-019. Named in Limits: T-005 (resume test), T-006 (B/A checks, the missing
   tools, viewer), T-011 (merge at C stays the human's), T-015, T-016, T-017, T-018. Not named, with the reason:
   - T-012 (built, closed without adoption): drafts of a split of HLR-000 that the owner did not adopt; no
     user-visible capability is missing.
   - T-014: this task; its result is the README itself.
   - T-019: run summaries missing for some of asdlc's own past runs; a gap in this repository's records, not in
     what the tool does for a reader's repository.
   Non-goals (HLR-000 §3) stated: no orchestrator/daemon/queue/scheduler, no script that chains roles, no
   database, no structured records. Findings also named: F-023 (stop of a Codex/Antigravity/Copilot run with a
   child command) and F-013 item 4 (no bookkeeper run on a single record; checked:
   `run-role --role bookkeeper --task T-014 --record x --dry-run` says "the bookkeeper needs --run <runId>").
   Open findings not named, with the reason: F-017 (its effect is fixed by LLR-021, T-008 accepted: `orient`
   reports "possible" members, `src/tools/orient.ts` 80–94; the finding's Status line was not updated), F-016
   item 2 (fixed by T-013, accepted), F-004, F-012, F-021 (this repository's own inputs and historical reviews),
   F-013 items 1–3, 5, 6 (settled, covered by T-017, or behaviour rather than a gap). PASS.
5. Counterexample. INSPECTION: `git show 8968cd8:README.md` (12 lines) has no install, no mode, no limit: it fails
   parts 1–4.

NOT RUN: the `process/input/procedure.md` test phase, because that file is still the template's skeleton (no test
command defined). The change is README-only; no code changed. `npm run build` (tsc) passed in the clone (check 1).

Adjacent defect found, filed: F-025 (the template's AGENTS.md tells a target to run `npm run asdlc -- orient`,
which exists only in asdlc's own repository).

## 2026-12-01, run T-014-builder-3 (purpose revise, after R-T-014-1)

Baseline: start commit 8968cd8; HEAD at run start 6ca0f63. Pre-existing untracked file, not mine:
`process/output/tasks/T-014/runs/T-014-builder-3.md` (the runner's run record). README commit of this round:
a744341df2d060242171595cc527409be48563bb (the implementing commit for every check below).

### The two corrections, each closed by a rule

1. Paths with spaces (R-T-014-1 item 1). Rule: every path a command in the README holds is in double quotes, and the
   alias is in single quotes around the double-quoted path, so the path stays one argument when the alias expands.
   Applied to every instance: the direct invocation `node "<clone>/dist/cli/asdlc.js"`, the alias line, `asdlc init
   "<target>"`, `asdlc doctor "<target>"`. No other command in the README holds a path (`git clone <url>` and
   `cd asdlc` name no reader path; the mode commands take task ids and run ids).
2. T-006 limit (R-T-014-1 item 2). Rule: the T-006 limit names every capability T-006's task record lists as missing.
   Added: decision coverage at A, the HLR → LLR → code → test trace at B, the trace in both directions at A with
   unlinked items listed as derived, and the five planted defects T-006 names. The rule applied to the other
   non-accepted tasks (each task record read again against its limit) gave the three changes below.

Limits brought to the records at a744341 (the manager's commits since round 2):
- T-005: the resume test has run (`process/verification/outputs/T-005/resume-test.txt`, no task state lost); the
  round-2 line "has not been run yet" was no longer true. The limit now says what T-005 still lacks (F-027: the
  manager's procedure around a role run is not in the manager prompt).
- T-021 (F-026) and T-022 (F-025), proposed since round 2, are named.

### Checks

1. Install, end to end, paths with spaces, bash and zsh: EXECUTED, `process/verification/outputs/T-014/install-end-to-end-paths-with-spaces.txt`.
   Method: the README's `sh` blocks are extracted in order by a script (no hand copy), `<clone>` and `<target>` are
   filled with `…/T-014-install-*/with space/asdlc` and `…/with space/my target` (a fresh `git init`), the clone URL
   is replaced by the local repository (the commit is not pushed); each step runs with its own exit status, no
   pipe. Expected: each step exit 0, `init` reports the installed tree, `doctor` reports and exits 0. Actual, in
   bash 3.2.57 and in zsh 5.9: clone, `cd`, `npm ci`, `npm run build`, the alias, `init` (38 installed), `doctor`
   (10 ok, 4 gaps, "nothing stops") each exit 0; `asdlc` with no arguments exit 0; a second `init` after an owner
   edit keeps AGENTS.md (kept 11, refreshed 26). Counterexample in the same run: the round-2 alias form prints
   `Error: Cannot find module '…/with'`, as R-T-014-1 reported. Both temporary roots deleted. PASS.
2. Commands: EXECUTED, `process/verification/outputs/T-014/commands-in-usage-r3.txt`.
   Every `asdlc` command and flag in the README is in the usage text (`process/verification/outputs/T-014/usage.txt`;
   `src/cli/asdlc.ts` unchanged since round 2, stated in the file). PASS.
3. Modes: INSPECTION. The Directed mode and Pull mode parts are unchanged since round 2; R-T-014-1 found them in
   agreement with `PROCESS.md` §6. PASS.
4. Limits: EXECUTED, `process/verification/outputs/T-014/limits-task-states-r3.txt`.
   Not accepted at a744341: T-005, T-006, T-011, T-014 (revise), T-015, T-016, T-017, T-018, T-021, T-022 (proposed),
   T-012 (built), T-019 (proposed). All are named in Limits except T-012, T-014 and T-019, for the reasons of round 2
   (accepted by R-T-014-1). T-014 appears once, as the task the resume test resumed. PASS.

NOT RUN: the `process/input/procedure.md` test phase (still the skeleton, no test command). The change is README-only;
`npm run build` (tsc) exit 0 in both clones (check 1).
