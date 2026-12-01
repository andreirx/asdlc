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

## Round 2, purpose implement (run T-020-builder-2, 2026-12-01)

Baseline: `518ee6c`. Pre-existing tree change, not mine: `tasks/T-020/runs/T-020-builder-2.md` (run-role).

Change, LLR-025: `BARE_TXT` in `src/core/gate.ts` takes an optional `…/` or `.../` right after the opening backtick;
the captured name and its path (`outputs/<T>/<name>`) are as before. The rule closes the class "a short prefix before a
bare name": one pattern reads the bare and the prefixed form alike, so `lineEvidence`, `reportEvidencePaths` (the tool's
existence lookup) and the per-line evidence check change together. The full-path check is not touched.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| New tests fail before the fix | `npm test -- src/tools/gate.test.ts -t LLR-025`, `src/core/gate.ts` unchanged | the `…/` and `.../` cases and the counterexample fail; the unchanged-forms case passes | 3 failed, 1 passed, exit 1; the failures show no "named:" path and a line finding | EXECUTED | `process/verification/outputs/T-020/implement-test-before-fix.txt` |
| LLR-025 tests after the fix | same command | 4 pass | 4 passed, exit 0 | EXECUTED | `process/verification/outputs/T-020/implement-test-llr025.txt` |
| Full suite | `npm test` | all pass | 27 suites, 286 tests pass, exit 0 | EXECUTED | `process/verification/outputs/T-020/implement-npm-test.txt` |
| Typecheck and build | `npm run typecheck`, `npm run build` | exit 0 | exit 0, exit 0 | EXECUTED | `process/verification/outputs/T-020/implement-typecheck-build.txt` |
| Live gate of T-009 (LLR-025 live oracle) | `npx tsx src/cli/asdlc.ts gate --task T-009 --root <detached worktree of 518ee6c>` (the main tree's committed `gate/T-009.md` is not rewritten) | `evidence` lists line 27, 28, 75 only, waived by W-016–W-018 | as expected; diff with the committed result: only the date and the thirteen lines 77–81, 115–117, 150–152, 175–176 removed | EXECUTED | `process/verification/outputs/T-020/implement-live-gate-T-009.txt` |

The tests (`src/tools/gate.test.ts`, describe "LLR-025"): T-009's line 78 copied unchanged with the file stored →
`evidence` pass, no finding; the same with `.../` → the same; without the file → one `evidence:line-8` finding whose
text holds `(named: process/verification/outputs/T-9/implement-typecheck-build.txt)`; `` `zsh …/implement-e2e-stop.sh
<checkout>` ``, `` `…/sub/implement-typecheck-build.txt` `` and `` `…/implement-e2e-stop.sh` `` (files stored) → the
line finding with no "named:". The bare `` `test.txt` `` case is in the passing fixture, unchanged (full suite).

Not run: nothing the LLR asks for. The committed `process/verification/gate/T-009.md` still shows the old result; the
manager reruns the gate when a decision needs it. The temporary worktree `$TMPDIR/T-020-live` is removed
(`git worktree list` shows the main tree only).
