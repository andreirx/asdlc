Task: T-035
Run: T-035-builder-1 (specify)

# T-035 — test report, specify round

This run writes the low-level requirement of T-035 (level B: full LLRs; the design note, if the manager wants one for
a change to one selector, and the implementation come after review). No code changed, so no test was run against code.

## Deliverables

- `process/output/llr/LLR-046.md` — the reviewer's `diff` holds the tracked and the untracked changes in the task's
  `Files` (one rule, `inFilesScope`; a `Files` path is literal); no path in `Files` keeps today's whole-repository diff
  and says so; the scoped pack line and empty-diff note; `packs.md` (both copies) says what the diff is; preservation
  of LLR-016's basis rules and of the exclusions; the oracle, with the live T-024 size check.
- `process/verification/outputs/T-035/specify-baseline.txt` — the measurements the LLR cites.
- `process/output/ledger/src.md` — one entry for the next session.

## Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Size of today's tracked diff of T-024 | `git diff 1a1b4e0 -- .` with the selector's exclusions, `wc -c` | close to F-035's 985,896 | 927,409 bytes | EXECUTED | `process/verification/outputs/T-035/specify-baseline.txt` §2 |
| Size of the same diff limited to `Files: src/` | `git diff 1a1b4e0 -- src/`, `wc -c` | well under 1,048,576 | 238,705 bytes | EXECUTED | `process/verification/outputs/T-035/specify-baseline.txt` §3 |
| Untracked files under `src/` | `git ls-files --others --exclude-standard -- src/` | none or few | none | EXECUTED | `process/verification/outputs/T-035/specify-baseline.txt` §4 |
| Other tasks' commits inside T-024's scope | `git log 1a1b4e0..HEAD -- src/` | T-025's commits present | three T-025 commits | EXECUTED | `process/verification/outputs/T-035/specify-baseline.txt` §6 |
| The one scope rule exists, and orient duplicates it inline | `grep` in `src/core/candidate.ts`, `src/tools/orient.ts` | `inFilesScope`; inline filter at orient line 180 | as expected | EXECUTED | `process/verification/outputs/T-035/specify-baseline.txt` §8 |

## Not run

- Unit tests and the live `orient` of T-024: they belong to the implement round (LLR-046, oracle).

## Open points for the manager

- F-035's second point (`run-role` warns before a provider call that a pack is too large) is outside `Files`
  (`src/tools/run-role.ts`); LLR-046 leaves it out.
- With `Files: src/`, T-024's diff still holds T-025's changes under `src/`; LLR-046 does not narrow a scope the task
  record gives.

# Design round (run T-035-builder-2)

This run writes the design note of T-035. No code changed.

## Deliverables

- `process/output/design/DDD-004-diff-in-files.md`: D-1 the tracked names are listed by git and kept by
  `inFilesScope`, and only kept names reach git as `:(literal)` pathspecs (no second call when none is kept); D-2 the
  untracked filter uses `inFilesScope` too; D-3 the three expectations of `start-commit.test.ts` that LLR-046 changes;
  D-4 the words.
- `process/output/findings/F-036.md`: `src/tools/start-commit.test.ts` is not in T-035's `Files`.
- `process/output/llr/LLR-046.md`: a dated correction of P-1 (the right test file and its three changed lines).
- `process/verification/outputs/T-035/design-probe.txt`: the evidence.

## Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Where the LLR-016 tests are | `grep` in `src/tools/start-commit.test.ts` | the LLR-016 tests and their fixture `Files` | in `start-commit.test.ts`, fixture `Files: src/`, lines 139, 143, 150 | EXECUTED | `process/verification/outputs/T-035/design-probe.txt` §1 |
| Readers of the selector's words | `grep -rln` over `src` | `orient.ts` and its tests only | `orient.ts`, `orientation.test.ts`, `start-commit.test.ts` | EXECUTED | `process/verification/outputs/T-035/design-probe.txt` §3 |
| Git reads a plain pathspec as a glob, `:(literal)` as a path | temporary repository, `git diff --name-only` | glob matches `src/a.ts`; literal matches only `src/*.ts` | as expected | EXECUTED | `process/verification/outputs/T-035/design-probe.txt` §5 |
| A pathspec outside the repository fails | same repository, `-- ../outside` | git fails | exit 128, "is outside repository" | EXECUTED | `process/verification/outputs/T-035/design-probe.txt` §5 |
| No pathspec gives the whole tree | same repository, `git diff --stat HEAD --` | every change | 5 files | EXECUTED | `process/verification/outputs/T-035/design-probe.txt` §5 |
| Baseline of the two test files | `npm test -- src/tools/start-commit.test.ts src/tools/orientation.test.ts` | pass | 2 suites, 34 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-035/design-probe.txt` §6 |

## Not run

- The implementation and its tests: they come after the design review, and after the manager decides F-036.
