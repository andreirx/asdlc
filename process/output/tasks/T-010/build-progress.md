# T-010 — test report (implement round 1, run T-010-builder-2)

Baseline: `HEAD` 58bf68a at launch; the task's start commit is 844c2b8 (`status.md`). Pre-existing in the tree at
launch: the untracked run record `runs/T-010-builder-2.md` (run-role's).

## Outcome

A task's current candidate is the `Candidate` of its newest finished builder run record (LLR-018). `gate` judges
reviews and trace verifications against it, and names its source in the head line. `run-role` gives it to a
reviewer or verifier and writes it into their run record. When the working tree gives another candidate, both tools
print the same line ("The working tree has moved on since builder run <id>: its candidate is now <tree>."), which is
not a finding, a warning or an unknown key. A task with no finished builder run keeps the tree's candidate. The exit
criterion holds in the first case of `src/tools/current-candidate.test.ts`: after task B changes `src/a.ts`, in
task A's `Files`, A's review passes in the gate, nothing is stale, and the moved-tree line is printed under the head
line, and a dry run and a run of A's reviewer state it too. On the baseline the same test fails: the gate takes the
tree's candidate.

## Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Baseline suite | `npm test` on 58bf68a, before any change | all pass | 208 passed, exit 0 | EXECUTED | process/verification/outputs/T-010/baseline-npm-test.txt |
| Baseline of the T-010 tests | the new tests (pure part removed) in a temporary worktree at 58bf68a | fail | 6 failed of 6, exit 1 | EXECUTED | process/verification/outputs/T-010/baseline-exit-criterion.txt |
| Baseline, gate half of the exit criterion | the exit-criterion test without its run-role wording assertions, same worktree | fail at the gate | fails at `g.result.candidate`: the gate gives the tree's candidate (`…+cd0bf7…`), not A's recorded one (`…+a72a6f…`), exit 1 | EXECUTED | process/verification/outputs/T-010/baseline-exit-criterion-gate.txt |
| Types | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | process/verification/outputs/T-010/typecheck.txt |
| T-010 tests | `npm test -- src/tools/current-candidate.test.ts --verbose` | all pass | 8 passed, exit 0 | EXECUTED | process/verification/outputs/T-010/t010-tests.txt |
| Whole suite | `npm test` | all pass | 216 passed (208 + 8 new), exit 0 | EXECUTED | process/verification/outputs/T-010/npm-test.txt |
| Gate on this repository's records | `npx tsx src/cli/asdlc.ts gate --task <T>` for T-007, T-004, T-003, T-010, in a temporary worktree of HEAD plus the changes | T-007's approved review current with the moved-tree line; T-003, T-004 stale (F-021) | as expected | EXECUTED | process/verification/outputs/T-010/live-gate.txt |
| Live run with a real provider | — | — | — | NOT RUN | the checks need none; a run-role launch of a reviewer on T-010 after this run is the first live use |

`input/procedure.md` defines no test command (placeholders only); `npm test` and `npm run typecheck` are the checks.
Isolation: the tests build their repositories under `/private/tmp/T-010-current-*` and remove them; the worktrees
`/private/tmp/T-010-baseline-*` and `/private/tmp/T-010-live-*` were removed (`git worktree list` shows one).

## LLR-018 → tests (`src/tools/current-candidate.test.ts` unless named)

| Oracle clause of LLR-018 | Test | Result |
|---|---|---|
| Exit criterion: B changes A's file after A's review; review current, nothing stale, head line `(builder run T-A-builder-1)`, moved-tree line after it; reviewer dry run and run state X and the line; run record `Candidate: X` | "exit criterion: task B changes a file in A's Files …" | PASS |
| A second finished builder run records Y: the review naming X is stale; the reviewer is told Y | "a second finished builder run of A records Y …" | PASS |
| A builder run with no `Ended` newer than a finished one: the finished one's candidate is current | "a builder run with no Ended …"; pure: "takes the highest finished run number …" | PASS |
| No builder run record: the tree's candidate, it follows an in-scope edit, no moved-tree line, head line `(working tree)` | "a task with no builder run record …" | PASS |
| Newest finished builder run with no `Candidate`: unknown, the older one not used, the reviewer not launched | "the newest finished builder run has no Candidate …"; pure: "a newest finished run with no readable Candidate …" | PASS |
| Tree equal to the recorded candidate: no line; the context says the working tree is the candidate | exit-criterion test, before B's run; `run-role.test.ts` "LLR-004, LLR-006 …" | PASS |
| The empty `Start commit` warning concerns the tree when the candidate is recorded | "a blank Start commit line after a builder run …" | PASS |
| The line when the tree's candidate cannot be computed (no readable `Files`) | `gate.test.ts` "task.md gives no readable Files and no review exists …" (second half) | PASS |
| An unreadable `Start commit` still stops a judging role; with no builder run the gate's candidate is unknown | `start-commit.test.ts` "an unreadable start commit: gate lists it unknown …" (unchanged) | PASS |

## Changed expectations in existing tests (the accepted behavior changed: LLR-018)

- `src/tools/run-role.test.ts`, "LLR-004, LLR-006 …": the reviewer's context now reads `(recorded by builder run
  T-B-builder-1)`, not `(computed from the working tree at launch)`. After the later in-scope edit, the reviewer is
  told the recorded candidate, and its run record names it. The old line "The newest builder run that recorded a
  candidate, …" is replaced by the moved-tree line (LLR-018 says so).
- `src/tools/start-commit.test.ts`, exit criterion of T-007: the context line names the builder run. Its last part
  (the `Start commit` line removed) expected the review to go stale. Since T-010, the recorded candidate stays
  current. The test now asserts that, and that the moved-tree line names the tree's `HEAD`-based candidate.
- `src/tools/gate.test.ts`, "task.md gives no readable Files …": the case holds only when no builder run has finished,
  so the fixture's builder run loses its `Ended` for the first half. A second half asserts the T-010 behavior: with a
  finished run, the recorded candidate is current, the missing review is a finding, and the line says the tree's
  candidate cannot be computed.

## Files changed

| File | Why |
|---|---|
| `src/core/candidate.ts` | LLR-018 rule, pure: `newestFinishedBuilderCandidate`; the source type and name; the two line texts, shared by both tools |
| `src/tools/candidate.ts` | `currentCandidateOfTask`: reads the builder run records, applies the rule, computes the tree's candidate and the line; one computation for `gate` and `run-role` |
| `src/tools/gate.ts` | gathers the current candidate through `currentCandidateOfTask` |
| `src/core/gate.ts` | new facts (source, unknown reason, line); head line names the source, line after it; blank-line warning wording by source |
| `src/tools/run-role.ts` | judging launch uses the current candidate; context, dry run and run record name its source and carry the line; `builtCandidate` and its line removed (replaced) |
| `src/tools/current-candidate.test.ts` | new: the LLR-018 oracle and the exit criterion |
| `src/tools/run-role.test.ts`, `src/tools/start-commit.test.ts`, `src/tools/gate.test.ts` | changed expectations, above |
| `process/output/ledger/src.md` | what the next session must know |

One local detail beyond the LLR's words: `run-role`'s warning for an empty `Start commit` line follows the same rule as
the gate's ("the working tree's candidate's baseline is HEAD" when a builder run recorded the candidate). It is the
same class: the warning names what it concerns.

## Not done, and why

- `PROCESS.md` §2 "Candidate identity" still says `run-role` computes the candidate before a reviewer runs. That file is
  outside `Files`; the replacement sentence is in LLR-018, for the manager.
- T-003 and T-004 still read stale (F-021, a decision for the owner); see `live-gate.txt`.
