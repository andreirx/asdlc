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
