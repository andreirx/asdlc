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

# Implement round (run T-035-builder-3)

Implements LLR-046 by DDD-004, with D-2 as corrected (C-T-035-1, B-T-035-1). Baseline: HEAD e460702.

## Changed files and why

- `src/tools/orient.ts`: the `diff` case (LLR-046). It now has:
  - a scoped tracked half through the new private `trackedDiffInFiles` (D-1): names listed by git, kept by
    `inFilesScope`, kept names given to git as `:(literal)`, and no second call when none is kept;
  - an untracked half filtered by `inFilesScope`, which leaves out every task's `status.md` (`TASK_STATUS_FILE`, D-2');
  - the fallback notice for a task with no path in `Files`, the scoped pack line and the scoped empty note (D-4);
  - `gitDiff`, a private helper for both git diff calls;
  - an import of `inFilesScope` from `core/candidate`.
  The old comment "an out-of-scope change is the reviewer's business" is gone, because it is no longer true.
- `src/tools/orientation.test.ts`: a new describe block "T-035 …" with six cases, the oracles of LLR-046 and of its P-3
  correction.
- `src/tools/start-commit.test.ts`: the three expectations of DDD-004 D-3.
  - Line 139 and line 150: the scoped empty note.
  - The HEAD case: the uncommitted edit is now `src/b.ts`, inside `Files: src/`, and is asserted present. `lib/a.ts` is
    asserted absent. The committed edit is still absent.
- `process/prompts/packs.md`, `template/process/prompts/packs.md`: the `diff` row says what the diff is. The two
  copies are identical.
- `process/output/design/DDD-004-diff-in-files.md`, `process/output/llr/LLR-046.md`: dated entries (D-2', P-3).

## Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| New tests fail before the change | the new `orientation.test.ts` in a worktree at e460702, `npm test -- src/tools/orientation.test.ts` | the six T-035 cases fail, the 19 others pass | 6 failed, 19 passed; reasons: B-EDIT/X-EDIT present, no notice, a pack line where none was due, UNTRACKED-STATUS present | EXECUTED | `process/verification/outputs/T-035/baseline-new-tests-fail.txt` |
| Full suite after the change | `npm test` | all pass | 34 suites, 479 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-035/test-full.txt` |
| Build and typecheck | `npm run build`; `npx tsc --noEmit -p .` | exit 0 | exit 0, exit 0 | EXECUTED | `process/verification/outputs/T-035/build.txt` |
| Live: T-024's reviewer pack | `npm run asdlc -- orient --role reviewer --task T-024` | the diff is the `src/` change since 1a1b4e0; total under 1,048,576 | diff 252,884 bytes (equals `git diff 1a1b4e0 -- src/`); pack 15 files, 410,811 bytes; `--content` 411,656 characters | EXECUTED | `process/verification/outputs/T-035/live-orient-T-024.txt` |
| The two copies of `packs.md` are identical | `diff process/prompts/packs.md template/process/prompts/packs.md` | no output | no output | EXECUTED | `process/verification/outputs/T-035/packs-diff.txt` |

The live diff is 252,884 bytes, not the 238,705 measured at specify. The difference is T-035's own uncommitted edit of
`src/tools/orient.ts`, which lies inside T-024's `Files: src/`. The diff equals `git diff 1a1b4e0 -- src/` of the same
tree, byte for byte.

## Not done, for the manager

- `process/VERSION` records the sha256 of `process/prompts/packs.md`, which this task changes. `doctor` will report
  "1 of 11 prompts differ from their recorded digests" until VERSION is refreshed (observed:
  `process/verification/outputs/T-035/doctor.txt`, line 13). VERSION is not in `Files`.
- The P-3 correction of LLR-046 narrows a verified rule (V-req-T-035-1 verified the earlier text). B-T-035-1 asks for
  it to be req-verified.
- F-035's second point (`run-role` warns before it sends a pack that is too large) is not in this task.
