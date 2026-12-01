# T-036 — build progress

## Round 1, specify (run T-036-builder-1), 2026-12-01

Baseline: HEAD 68805dbfc963ee59f19376daf23716c1d414b172. Changes already in the working tree before this run, not
this run's: `process/output/tasks/T-036/status.md` (modified) and `process/output/tasks/T-036/runs/` (untracked),
both written by run-role.

Deliverables of this run (level B, purpose specify: the LLRs, then stop):

- `process/output/llr/LLR-047.md`: the reviewer's `diff` item holds the basis, the `Files`, a change digest and two
  commands (tracked changes, untracked files in scope); it holds no line of the change. Parent HLR-000, the owner's
  words `human-2026-12-01-18-27.txt`. The preservation duties are P-1 to P-4, and the oracles follow them.
- `process/output/findings/F-037.md`: `src/tools/run-role.test.ts` line 252 expects diff text in the reviewer's
  context; the file is not in `Files`. Proposed fix: add it to `Files`.
- `process/verification/outputs/T-036/specify-baseline.txt`: the measurements below.

No source file, test or prompt was changed in this run.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| T-024's reviewer pack before T-036 | `npm run -s asdlc -- orient --role reviewer --task T-024` (and `--content`, `wc -c`) | a pack whose `diff` item holds the change text | 15 files, 412,353 bytes; `diff` item 252,884 bytes; delivered text 414,173 bytes, 413,174 characters; exit 0 | EXECUTED | `process/verification/outputs/T-036/specify-baseline.txt` §2, §3 |
| git's literal pathspec selects what `inFilesScope` selects | probe in a temporary repository (commands in §4) | a path and the paths below it, component boundaries, no glob; outside the repository refused | as expected; outside: exit 128. One exception, recorded in LLR-047: with `core.ignorecase=true`, `ls-files --others` lists a wrongly cased `Files` path | EXECUTED | `specify-baseline.txt` §4 |
| Roles that receive `diff` | `grep` in `process/prompts/packs.md` | the reviewer only | the reviewer only (the req-verifier's row says it never sees it) | EXECUTED | `specify-baseline.txt` §5 |
| Tests that read the item or depend on its bytes | `grep` in the three test files | — | `start-commit.test.ts`, `orientation.test.ts` (in `Files`); `run-role.test.ts` lines 252 and 274 (not in `Files`) | EXECUTED | `specify-baseline.txt` §6 |

The temporary repositories (`/tmp/T-036-probe.*`) were removed. The test suite was not run: this run changes no code
(NOT RUN, nothing to test).

### What the design must settle (for the next run, purpose design)

- How `orient` computes the digest without delivering the text (it reads the text as now). How the tests run the item's
  two lines (`sh -c` in the fixture).
- The words of the reviewer prompt's one or two lines, and of the `packs.md` row.
- Whether F-037 is resolved (the manager's edit of `Files`) before the build.

## Round 2, specify (run T-036-builder-2), 2026-12-01, after V-req-T-036-1

Baseline: HEAD b63ad6a. Already in the working tree before this run, not this run's work:
`process/output/tasks/T-036/runs/T-036-builder-2.md` (untracked, written by run-role).

Deliverable: a dated correction appended to `process/output/llr/LLR-047.md`, as the manager's disposition in
`task.md` says. P-1 no longer promises the exact earlier selection. The commands show what git selects for the
`Files` paths as written, with today's exclusions. `orient`'s own two decisions (empty or not, the digest) keep
`inFilesScope`, and for an unusual spelling the two selections can differ. This is accepted, and no oracle is added
for it. The text above the correction is unchanged (append-only).

No source, test or prompt was changed. No check was run: the correction changes no measured fact (NOT RUN, nothing
to measure). The evidence cited is unchanged: `process/verification/outputs/T-036/specify-baseline.txt` §4.

## Round 3, design (run T-036-builder-3), 2026-12-01, after V-req-T-036-2 (verified)

Baseline: HEAD 1fef759. Already in the working tree before this run, not this run's work:
`process/output/tasks/T-036/runs/T-036-builder-3.md` (untracked, written by run-role).

Deliverable: `process/output/design/DDD-005-diff-as-commands.md`, with decisions D-1 to D-6:
- D-1: the item text is built by a local function in `orient.ts`.
- D-2: outside the repository is decided by `inside` from `tools/depgraph`.
- D-3: every pathspec is single-quoted.
- D-4: the tests' helpers read the change through the commands, so LLR-046's assertions run unchanged.
- D-5: the outside-path notice is given only with the item.
- D-6: the exact words of `packs.md` and `reviewer.md`.

The note also has the table of every test expectation that changes, with its reason. No source, test or prompt was
changed.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| The planned command lines give LLR-046's paths | the lines of LLR-047, built for six `Files` forms on LLR-046's fixture, run with `sh -c` in a temporary repository | `src/a.ts`; under `src/`; the whole repository without the session summary; nothing for `src/*.ts` (literal); `src/it's.ts` (quoting); no `status.md` | as expected; every command exit 0 | EXECUTED | `process/verification/outputs/T-036/design-probe.txt` |
| Cited test lines | `sed -n` on the two test files | the lines DDD-005 names | as named | EXECUTED | (inspection; the lines are quoted in DDD-005) |

The probe's temporary repository (`/tmp/T-036-design.*`) was removed. The test suite was not run: no code changed
(NOT RUN).

## Round 4, implement (run T-036-builder-4), 2026-12-01

Baseline: HEAD 530990f. Already in the working tree before this run, not this run's work:
`process/output/tasks/T-036/runs/T-036-builder-4.md` (untracked, written by run-role). Implemented: LLR-047 with its
correction, and DDD-005 with D-2, D-4 and D-6 as B-T-036-1 corrected them (dated entry appended to DDD-005).

### Results per obligation

| Obligation | Check | Expected | Actual | Result | Label | Output |
|---|---|---|---|---|---|---|
| LLR-047 rule: the item holds the basis, `Files`, digest and two commands, and no line of the change | `orientation.test.ts`, T-035 block: `expectCommandsOnly` on every `Files` form (both command lines, a 64-hex digest, none of the edit markers, no `diff --git` line); `start-commit.test.ts` `reviewerDiff` (no `+export`/`-export` line in the item) | as stated | all pass | PASS | EXECUTED | `process/verification/outputs/T-036/test-full.txt` |
| LLR-047 P-1 (corrected): the commands show the changes under `Files` | the T-035 block's LLR-046 assertions, read through the commands run in `sh` (D-4) | the same paths per `Files` form as LLR-046's oracle | pass | PASS | EXECUTED | `test-full.txt` |
| Outside paths (D-2 corrected) | test "a Files path that is absolute or starts with .. …": `src/a.ts ../outside /abs/path <absolute inside> ..shared/x` | three notices; commands exit 0; `..shared/x` stays; the absolute path's file not shown | pass | PASS | EXECUTED | `test-full.txt` |
| Quoting (D-3) | test "a Files path with a quote runs as printed in sh" | `'\''` in the item; the untracked file read | pass | PASS | EXECUTED | `test-full.txt` |
| P-2: notices and delivered-or-not unchanged | the unchanged assertions in `start-commit.test.ts` (empty, unreadable, blank) and `orientation.test.ts` (empty note, no-`Files` notice) | unchanged notes | pass | PASS | EXECUTED | `test-full.txt` |
| P-3: the digest moves with the change | new test "the item's digest moves with the change and only with it"; `run-role.test.ts` lines 274–288 unchanged (the reviewer is launched after an in-scope edit) | same sha256 when nothing changed; another after an edit; the reviewer launched | pass | PASS | EXECUTED | `test-full.txt` |
| P-4: no session summary, local file or task status file | no-`Files` cases with a tracked and an untracked summary, a `.local` file and the `status.md` change (D-4 corrected); `orientation.test.ts` lines 95–102 | none of their markers printed; the in-scope edits printed | pass | PASS | EXECUTED | `test-full.txt` |
| Tests fail before the change, for the intended reason | the three changed test files against the unchanged `orient.ts` | the new assertions fail: no command line in the item, the old pack line | 15 failed, 40 passed; failures are "the diff item has no line starting …" and the old labels | PASS | EXECUTED | `process/verification/outputs/T-036/baseline-new-tests-fail.txt` (exit status not captured, noted in the file) |
| Full suite | `npm test` | exit 0 | 34 suites, 482 tests passed, exit 0 | PASS | EXECUTED | `test-full.txt` |
| Typecheck and build | `npm run typecheck`; `npm run build` | exit 0 | exit 0; exit 0 | PASS | EXECUTED | `process/verification/outputs/T-036/build.txt` (build and typecheck) |
| Prompts, both copies one text | `diff` of the two `packs.md` and the two `reviewer.md` | no output | no output, exit 0 | PASS | EXECUTED | `process/verification/outputs/T-036/doctor.txt` |
| Live: T-024's reviewer pack before and after (the task's exit) | `npm run -s asdlc -- orient --role reviewer --task T-024` (and `--content`) | item under 2,000 bytes; the pack smaller by the difference | pack 412,353 → 160,427 bytes; item 252,884 → 831 bytes; the other 127 bytes are the longer `reviewer.md` (2,667 → 2,794); delivered text 161,483 characters; the item's commands, run as printed, exit 0 | PASS | EXECUTED | `process/verification/outputs/T-036/live-orient-T-024.txt`; before: `specify-baseline.txt` §2 |

### Files changed and why

- `src/tools/orient.ts`: `leftOutOfCommands` (D-2 corrected), `shellWord` (D-3), `diffCommandsText` (D-1). The `diff`
  branch delivers the commands item, with the new pack line, the digest of the change text, and a notice per path left
  out (D-5). The exclusion pathspecs move out of the `try` block, so the item uses the same list as the selection. The
  selection code is unchanged.
- `src/tools/orientation.test.ts`: the `readThroughCommands` helper, the T-035 block's `diffOf` (D-4), the new pack
  lines, the excluded files in the no-`Files` cases (D-4 corrected), and four new tests: outside paths, quoting, digest,
  and the commands-only assertions.
- `src/tools/start-commit.test.ts`: the same helper for `reviewerDiff`; three expected pack lines; the exit-criterion
  test reads the change through the commands (DDD-005, dated entry).
- `src/tools/run-role.test.ts` line 252: the context holds the tracked command line and not the line of the change
  (F-037).
- `process/prompts/packs.md`, `template/process/prompts/packs.md`: the `diff` row (D-6).
- `process/prompts/roles/reviewer.md`, `template/process/prompts/roles/reviewer.md`: two lines (D-6 corrected).
- `process/output/design/DDD-005-diff-as-commands.md`: a dated entry with the corrections as built.

### Not done here, and gaps

- `process/VERSION` records the old sha256 of `packs.md` and `reviewer.md`. `doctor` now says "2 of 11 prompts differ"
  (`doctor.txt`). VERSION is not in `Files`; the manager refreshes it after a prompt change.
- Coverage of changed lines was not measured in this run (NOT RUN: the coverage verifier's step at level B).
