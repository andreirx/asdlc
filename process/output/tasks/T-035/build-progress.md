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
