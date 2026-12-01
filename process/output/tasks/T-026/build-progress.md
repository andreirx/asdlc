# T-026 — build progress

## Round 1, specify (run T-026-builder-1), 2026-12-01

Baseline: HEAD c79952cf7df6b5f705c6fe20f5d0a6c8c8c1ecc4. Already in the working tree before this run, not this run's
work: `process/output/tasks/T-026/status.md` (modified) and `process/output/tasks/T-026/runs/` (untracked), both
written by run-role.

Deliverables of this run (level B, purpose specify: the LLRs, then stop):

- `process/output/llr/LLR-048.md`: at B and A, the `independence` check of the gate gives a finding when the run that
  placed the deciding review ran on a model that a builder run of the task used (model compared without the provider,
  without case). A self-review stays a self-review. Readable facts give a finding before unreadable ones give
  `unknown`. C and D do not change. A human review at B is shown by a waiver of "independence not shown", as at C.
- `process/output/llr/LLR-049.md`: at A, a second half of the same check: a human owner of the review, recorded as a
  decision `Rules: gate <T> human review approved`. Written to the option F-038 recommends; the owner's choice is open.
- `process/output/llr/LLR-050.md`: at B and A, before a review exists, a warning (not a finding) when the reviewer's
  `Default` assignment in `assignments.md` names a model a builder run of the task used.
- `process/output/findings/F-038.md`: point 1, the human-owner record at A (`DECISION_REQUIRED`); point 2, the
  `Reviewer` key of PROCESS.md §2 is no longer read by any tool; point 3, no separate `independence` command.
- `process/verification/outputs/T-026/specify-baseline.txt`: the facts below.

No source file, test or prompt was changed in this run.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Builder and reviewer models of every task | grep of `Level` in each `status.md` and of `Role`, `Model` and the placed record in each run record | — | no task at B or A has a review run on one of its builder models; no task is at A | EXECUTED | `process/verification/outputs/T-026/specify-baseline.txt` §1 |
| The gate's `independence` check today on two accepted B tasks | `npx tsx src/cli/asdlc.ts gate --task T-036` and `--task T-024` in a temporary clone of HEAD | `pass`, detail names the session only | `pass`, "R-T-036-1: separate session …", "R-T-024-3: separate session …" | EXECUTED | `process/verification/outputs/T-026/specify-baseline.txt` §2 |
| Where the check is, the facts the records give | `grep -n` in `src/core/gate.ts`; headers of a run record and a review | — | as quoted | EXECUTED | `process/verification/outputs/T-026/specify-baseline.txt` §3, §4 |

The temporary clone (`/tmp/T-026-clone.*`) was removed. The test suite was not run: this run changes no code (NOT RUN,
nothing to test).

### What the design must settle (for the next run, purpose design)

- How the gate gets `assignments.md` (a new `GateFacts` field read by `tools/gate`) and the builder runs' models.
- Where the halves of LLR-048 and LLR-049 sit in the existing if-else chain of `core/gate` lines 441–467, and the pass
  detail at B and A.
- A level-B and a level-A variant of the gate test fixture (`passingTask` is at C).
- Whether F-038 point 1 is answered before LLR-049 is built.

## Round 2, specify (run T-026-builder-2), 2026-12-01, after V-req-T-026-1

Baseline: HEAD 850b318. Already in the working tree before this run, not this run's work:
`process/output/tasks/T-026/runs/T-026-builder-2.md` (untracked, written by run-role).

Deliverables: one dated correction appended to each LLR; the text above each correction is unchanged (append-only).

- LLR-048: the check judges the deciding review (the newest review that names the current candidate, LLR-010
  correction 1), and is evaluated only when that review is approved. An older approval of the same candidate is never
  judged. Oracle added: an older same-model approval followed by a newer `revise` gives no finding.
- LLR-049: the open point is closed by the manager's disposition of F-038 point 1. A decision whose `Rules` cannot be
  read and that names the task is listed for the bookkeeper whatever the owner half's result (LLR-020's rule). Oracle
  added: both orders of a readable approval and an unreadable decision.
- LLR-050: when the warning's comparison cannot be made, the unreadable input is listed as an unknown entry
  (`assignments.md` / `reviewer (Default column)`, or a builder run's `Model`), without a finding and without a change
  to any check's result. The format-case oracle is replaced.

The rule of the class (the three findings are one class: a fact the gate cannot read must be visible as an unknown, and
a record that does not decide must not be judged): the independence rules read only the deciding review, and every
input they could not read is listed as an unknown entry, whatever the result of the rule.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| The code already selects the deciding review first | `grep -n "const judged" -A22 src/core/gate.ts` | `judged` returns the newest record for the current candidate only when its result is the success word | as expected (lines 369–389 at HEAD 850b318): an older approval is skipped once a newer record decides | EXECUTED | `process/verification/outputs/T-026/specify-r2-judged.txt` |

No source, test or prompt was changed. The test suite was not run: no code changed (NOT RUN, nothing to test).

## Round 3, design (run T-026-builder-3), 2026-12-01, after V-req-T-026-2 (verified)

Baseline: HEAD 3591b17. Already in the working tree before this run, not this run's work:
`process/output/tasks/T-026/runs/T-026-builder-3.md` (untracked, written by run-role).

Deliverable: `process/output/design/DDD-006-independence-b-a.md`, decisions D-1 to D-6:
- D-1: a new required fact `assignments: string | undefined` in `GateFacts`, read by `gatherFacts`.
- D-2: the B/A cases go into the existing chain of the independence branch, in LLR-048's order. At B and A, unreadable
  models are listed always.
- D-3: `approvesHumanReview` is beside `approvesMerge`. The branch gives the reviewer half and, at A, the owner half,
  and one `check` call gives the stronger of the two.
- D-4: the warning and its unknown entries are computed in `evaluateGate` after the independence check.
- D-5: the gate fixture's reviewer run gets model `n` (the builder keeps `m`), so the existing B/A tests pass unchanged.
- D-6: `PROCESS.md`, the `Reviewer` line and the CLI are not changed.

No source, test or prompt was changed.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Fixture models, B/A tests, `GateFacts` callers, imports, the independence branch | the `grep` commands in the output file | the facts DDD-006 cites | the fixture's builder and reviewer both use model `m`; four tests run the gate at B or A; `gatherFacts` is the only builder of `GateFacts`; `core/assignments` imports only `core/packs` and `core/task` | EXECUTED | `process/verification/outputs/T-026/design-probe.txt` |

The test suite was not run: no code changed (NOT RUN, nothing to test).

## Round 4, implement (run T-026-builder-4), 2026-12-01, after C-T-026-1 (all six decisions agreed)

Baseline: HEAD c7fa7eb. Already in the working tree before this run, not this run's work:
`process/output/tasks/T-026/runs/T-026-builder-4.md` (untracked, written by run-role).

Implemented: LLR-048, LLR-049 and LLR-050 with their corrections, as DDD-006 D-1 to D-6 say. No deviation from the
design.

### Files changed and why

- `src/core/gate.ts`
  - `GateFacts.assignments` (D-1, LLR-050).
  - `approvesHumanReview`, beside `approvesMerge` (D-3, LLR-049).
  - The local type `Half` (D-3). It is one result and one detail, and it has one user: the independence branch, which
    needs two halves before one `check` call. The simpler option was to call `check` in each branch, as before. That
    cannot give "the stronger of the two halves" at A.
  - The independence branch. `modelText` and `modelOf` are local helpers. The builder runs are ordered newest first.
    At B and A, the unreadable models are listed always. Case 3, "same model", sits after the two self-review cases.
    Cases 5 and 6 sit after the unreadable role or conversation case. The pass detail at B and A names the model.
    At A the owner half is added and one `check` gives the stronger half (D-2, D-3; LLR-048 and its correction,
    LLR-049 and its correction).
  - The warning block after the check (D-4; LLR-050 and its correction).
  - Two imports: `resolveAssignment` from `core/assignments` and `INPUT_DIR` from `core/layout`. Neither module
    imports `core/gate` (`design-probe.txt` §4; `core/layout` imports nothing).
- `src/tools/gate.ts`: one line. `gatherFacts` reads `process/input/assignments.md` with `readIn` (D-1).
- `src/tools/gate.test.ts`
  - The fixture's `builderRun` and `reviewerRun` take a model. The defaults are `m` and `n`, and the passing review
    reads `Reviewer: codex/n` (D-5). No existing expectation changed.
  - The import of `approvesHumanReview`.
  - A new `describe` "T-026: independence at B and A", with 20 tests, one or more per oracle line of LLR-048, LLR-049
    and LLR-050 and their corrections.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| The new tests fail on the old code | a worktree of HEAD c7fa7eb with the new `gate.test.ts` copied in (`approvesHumanReview` stubbed: it does not exist there); `npm test -s -- src/tools/gate.test.ts -t T-026` | the tests of new behavior fail; the cases that do not change pass | 15 failed, 5 passed (self-review once, "not shown" with a waiver, no owner half at B, no warning in the counterexamples, nothing listed at C) | EXECUTED | `process/verification/outputs/T-026/baseline-new-tests-fail.txt` |
| The new tests pass | `npm test -s -- src/tools/gate.test.ts -t T-026` | 20 passed | 20 passed | EXECUTED | `process/verification/outputs/T-026/test-full.txt` (the full suite holds them) |
| Full suite (preservation: P-1, P-2, the B and A tests of `design-probe.txt` §2) | `npm test -s` | every suite passes; no existing expectation changed | 34 suites, 502 tests passed (482 before + 20 new), exit 0 | EXECUTED | `process/verification/outputs/T-026/test-full.txt` |
| Types | `npm run -s typecheck` | exit 0 | exit 0 | EXECUTED | `process/verification/outputs/T-026/typecheck.txt` |
| Live gate on real tasks (P-3, the LLR-050 inspection) | `npx tsx src/cli/asdlc.ts gate --task T-036`, `T-024`, `T-026` in a temporary clone with this run's two source files | T-036 and T-024 `independence` pass and name the model; T-026 no warning | T-036 pass "model gpt-6.1-sol, used by no builder run of T-036"; T-024 pass "model gpt-6.2-astra …"; T-026 `not evaluated`, no warning, no unknown entry for assignments.md; all exit 0 | EXECUTED | `process/verification/outputs/T-026/live-gate.txt` |

The temporary roots `/tmp/T-026-base` (a git worktree, removed with `git worktree remove`) and `/tmp/T-026-live.*`
were removed.

### Not run, gaps

- Coverage of changed lines (level B): no coverage tool exists yet (T-028). NOT RUN.
- Level A is shown only by the unit fixture. No task of this repository is at A (`specify-baseline.txt` §1).
- `PROCESS.md` §2, the `Reviewer` row, is left to the manager (task.md, disposition point 2; DDD-006 D-6).

## Round 5, revise (run T-026-builder-5), 2026-12-01, after R-T-026-1 (revise, three changes, all taken whole)

Baseline: HEAD 38bb79b. Already in the working tree before this run, not this run's work:
`process/output/tasks/T-026/runs/T-026-builder-5.md` (untracked, written by run-role).

**The rule that closes the class.** The three changes are one class: evidence that was not read but was treated as
read. At B and A, every run or decision input the independence rules could not read is listed first, whatever the
verdict. An input that could not be read is a run file, or a `Role`, `Model`, `Conversation` or `Rules` that is
missing or reads `unknown`. Then a readable fact gives a finding. Otherwise an unread input, or no builder model at
all, gives `unknown`. Only then does the check pass. At C nothing changes (LLR-048 P-1). Recorded in DDD-006,
correction of this date.

### Files changed and why

- `src/tools/gate.ts`: `readRecords` keeps the names of selected files that could not be read. The run records are
  read with it, into `GateFacts.unreadableRuns` (change 1). `records` is now built on it and behaves as before.
- `src/core/gate.ts`: the independence block and the warning block.
  - `GateFacts.unreadableRuns` (change 1).
  - `roleAt`: at B and A, `Role: unknown` is no role (change 2).
  - `listRunEvidence`: lists every unread run input before the verdict, in the placing and the no-placer paths and in
    the warning block (change 3, and change 1's listing).
  - Two new `unknown` cases after case 6: a run file that cannot be read, and no builder run (change 1).
  - The owner half's `rulesOf`: `Rules: unknown` is no rule (change 2).
- `src/tools/gate.test.ts`: a new `describe` "R-T-026-1", with 9 tests that assert the result and the unknown entry
  (once). One test is the C preservation case. No existing expectation changed.
- `process/output/design/DDD-006-independence-b-a.md`: a dated correction for the new fact and the corrected decisions.
- `process/output/findings/F-039.md`: the same weakness at C and in the `acceptance` check, outside T-026's scope.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| The new tests fail on round 4's code | a worktree of HEAD 38bb79b with the new `gate.test.ts` copied in; `npm test -s -- src/tools/gate.test.ts -t R-T-026-1` | the 8 tests of the three changes fail; the C preservation test passes | 8 failed, 1 passed (the C case) | EXECUTED | `process/verification/outputs/T-026/revise-1-baseline.txt` |
| Full suite | `npm test -s` | every suite passes; the 9 new tests pass; no existing expectation changed | 34 suites, 511 tests passed (502 + 9), exit 0 | EXECUTED | `process/verification/outputs/T-026/revise-1-test-full.txt` |
| Types | `npm run -s typecheck` | exit 0 | exit 0 | EXECUTED | `process/verification/outputs/T-026/revise-1-typecheck.txt` |
| Live gate (P-3; the reviewer's read-only checks repeated through the CLI) | `npx tsx src/cli/asdlc.ts gate --task <T>` for T-023, T-024, T-025, T-035, T-036 and T-026, in a temporary clone with this run's two source files | the five accepted B tasks pass and list no new unknown entry; T-026 is `not evaluated`, with no warning | as expected; every run exit 0 | EXECUTED | `process/verification/outputs/T-026/revise-1-live-gate.txt` |

The temporary roots `/tmp/T-026-base` (a git worktree, removed with `git worktree remove`) and `/tmp/T-026-live.*`
were removed.

### Not run, gaps

- Coverage of changed lines (level B): no coverage tool yet (T-028). NOT RUN.
- The unreadable-file tests use `chmod 000`. Run as root, the file stays readable and those two tests would fail. The
  suite already uses `chmod` the same way.
- The same weakness at C and in `acceptance`: F-039, not corrected here.

## Round 6, revise (run T-026-builder-6), 2026-12-01, after R-T-026-2 (revise, two corrections of the same class)

Baseline: HEAD 94809b3. Already in the working tree before this run, not this run's work:
`process/output/tasks/T-026/runs/T-026-builder-6.md` (untracked, written by run-role).

The rule of round 5 is unchanged. These are its two remaining instances, both in the no-placer path at B and A.
It is recorded in DDD-006, correction of this date.

### Files changed and why

- `src/core/gate.ts`
  - The no-placer path at B and A: a run file that could not be read makes the reviewer half `unknown`, not "not
    shown" (R-T-026-2 change 1).
  - The approved-review listing at B and A: each builder run's unreadable `Conversation` is listed before the
    placing run is looked for (R-T-026-2 change 2).
- `src/tools/gate.test.ts`
  - The no-placer listing test now also asserts the builder's `Conversation` once (change 2).
  - A new test sets the two cases side by side (change 1). In one, the placing file cannot be read: `unknown`,
    listed once, `--enforce` 0. In the other, every file is readable and none placed the review: the finding,
    `--enforce` 1, cleared by a waiver.
- `process/output/design/DDD-006-independence-b-a.md`: a dated correction.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| The two tests fail on round 5's code | a worktree of HEAD 94809b3 with the new `gate.test.ts`; `npm test -s -- src/tools/gate.test.ts -t R-T-026-1` | the two tests of R-T-026-2 fail; the eight earlier tests pass | 2 failed, 8 passed | EXECUTED | `process/verification/outputs/T-026/revise-2-baseline.txt` |
| Full suite | `npm test -s` | every suite passes; no expectation weakened | 34 suites, 512 tests passed (511 + 1 new), exit 0 | EXECUTED | `process/verification/outputs/T-026/revise-2-test-full.txt` |
| Types | `npm run -s typecheck` | exit 0 | exit 0 | EXECUTED | `process/verification/outputs/T-026/revise-2-typecheck.txt` |
| Live gate, and the reviewer's reproduction | `npx tsx src/cli/asdlc.ts gate --task <T>` in a temporary clone for T-023, T-024, T-025, T-035, T-036 and T-026. Then T-036 with `T-036-reviewer-1.md` set to `chmod 000`, with `--enforce`. | B tasks pass; T-026 not evaluated; the T-036 reproduction gives `unknown`, the file listed once, no finding, exit 0 | as expected | EXECUTED | `process/verification/outputs/T-026/revise-2-live-gate.txt` |

The temporary roots `/tmp/T-026-base` (a git worktree, removed with `git worktree remove`) and `/tmp/T-026-live.*`
were removed.

### Not run, gaps

Unchanged from round 5. Coverage of changed lines was NOT RUN (no coverage tool yet, T-028). The `chmod 000` tests
assume the suite does not run as root. F-039 is in T-031.
