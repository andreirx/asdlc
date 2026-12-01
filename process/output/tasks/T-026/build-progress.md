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
