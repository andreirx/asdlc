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
