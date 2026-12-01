Task: T-026

# DDD-006 — independence at B and A: the facts, the order of the cases, the owner half, the warning, the fixture

Implements LLR-048, LLR-049 and LLR-050 with their dated corrections (verified: `process/verification/reviews/
V-req-T-026-2.md`), and the manager's disposition of F-038 in `task.md`. This note settles only what the rules leave
open: where the new facts come from, how the existing branch of `core/gate` takes the new cases without changing its C
results, where the owner half and the warning sit, and how the tests build a fixture at B and A. Evidence:
`process/verification/outputs/T-026/design-probe.txt` (§ numbers below) and `specify-baseline.txt`.

## Consumers

- `asdlc gate` (`src/tools/gate.ts`): `gatherFacts` builds `GateFacts`; `runGate` calls `evaluateGate` and writes
  `process/verification/gate/<T>.md`. These are the only builder and the only caller of `GateFacts` (§3).
- `run-role` and `orient` do not read the gate's result. A manager reads the gate's file and its "## Warnings" and
  unknown keys.
- The tests of `src/tools/gate.test.ts`. Four of them run the gate at B or A (§2: lines 114, 868, 901, 979). The
  passing fixture gives the builder run and the reviewer run the same model `m` (§1, lines 55 and 57). Without a change
  to the fixture, the test at line 114 would get the new same-model finding and exit 1.

## Ownership and flow

```
tools/gate.ts  gatherFacts
  └─ assignments: readIn(root, 'process/input/assignments.md')  → string | undefined     new fact (D-1)

core/gate.ts  evaluateGate
  ├─ judged(reviews) → approved (the deciding review, approved; else undefined)          unchanged
  ├─ independence
  │    D, candidate unknown, no approved deciding review                                  unchanged
  │    approved:
  │      reviewer half (D-2): no placer → as today; placer → cases 1–8 of LLR-048
  │      owner half (D-3), level A only: approvesHumanReview over the decisions
  │      one check: the stronger of the two halves; at B, C the reviewer half alone
  ├─ assignments warning (D-4): B, A, candidate known, no approved deciding review
  └─ … the other checks                                                                    unchanged
```

Policy stays in `core/gate`; `tools/gate` only reads one more file (ledger, T-004: "a new check goes into
`evaluateGate` with its fact added to `GateFacts`; the tool only gathers"). `core/gate` gets one new import,
`resolveAssignment` from `core/assignments`. That module imports only `core/packs` and `core/task` (§4), so no cycle
is made.

## Decisions

Decision D-1: the new fact is `readonly assignments: string | undefined` in `GateFacts`, required. It holds the text of
`process/input/assignments.md`, or `undefined` when the file cannot be read for any reason. `gatherFacts` reads it with
its existing `readIn`. Options: (a) text or `undefined` (recommended); (b) text, an unreadable reason, or `undefined`
for absence, as the `impact` fact does; (c) the resolved reviewer `Assignment`, computed in the tool. LLR-050 treats
absent, unreadable and unassigned the same way: one unknown entry. So (b) carries a difference no rule reads. (c) puts
the choice of the `Default` column, which is policy, in the tool. The field is required, as `level` is, so that a new
builder of `GateFacts` cannot leave it out by accident (the only builder is `gatherFacts`, §3).

Decision D-2: the reviewer half keeps the existing chain and inserts the B/A cases in LLR-048's order. The existing
branch at `src/core/gate.ts` lines 445–467 is changed in place:
- New local helpers in `evaluateGate`: `modelOf(r)`, which gives the `Model` value trimmed and lower-cased, or
  `undefined` when it is missing, empty or `unknown`; and `BA = level === 'B' || level === 'A'`.
- `builderModels`: the builder runs (`builderRuns`, line 305) with their `modelOf`, ordered by `recordNumber` of the
  file name, newest first. Same model = the first builder run whose model equals the placer's.
- At B and A, before the chain, the possible members are listed always: the placer's `Model` when `modelOf(placer)` is
  `undefined`, and `Model` of each builder run whose `modelOf` is `undefined`. This is the class rule of the `core/gate`
  header ("listed `unknown` always"); the existing `unclear` builder conversations are listed the same way, line 461.
- The chain: (1) role not reviewer → self-review; (2) builder conversation → self-review; (3) `BA`, placer model
  readable, a builder run with that model → finding `independence:<rid>`, the text of LLR-048 case 3; (4) role or
  conversation unreadable → `unknown` (today's line 464); (5) `BA`, placer model unreadable → `unknown`; (6) `BA`, a
  builder model unreadable → `unknown`; (7) `unclear` → `unknown` (today's line 465); (8) `pass`. At C the detail of (8)
  is today's words. At B and A it adds "; model <model>, used by no builder run of <T>".
Options: (a) insert the cases in the existing chain (recommended); (b) a second, separate B/A check named `model`.
Option (b) breaks the finding id the LLR gives (`<T>:independence:<rid>`), and a self-review would give two findings.
The no-placer path (`unfinished`, "independence not shown") is unchanged.

Decision D-3: the owner half is one exported pure function, `approvesHumanReview(rules, task)`, beside `approvesMerge`.
It uses the same split on `;` and `,` and the pattern `^gate\s+<T>\s+human\s+review\s+approved$` (case-insensitive).
The independence branch then reports through one helper:
- The reviewer half (D-2) no longer calls `check` itself. It returns `{ result, detail }`. Its findings are still made
  with `find` where they are made today.
- At level A, the owner half returns `{ result, detail }` from the decisions. A decision whose `Rules` gives
  `approvesHumanReview` → `pass` (the detail names it). Otherwise, an unreadable `Rules` in a decision whose text names
  the task (`textNamesId`) → `unknown`. Otherwise `has('reviewed')` → finding `independence:human owner`, else
  `pending`. Each decision whose `Rules` cannot be read and whose text names the task is pushed to `unknown`
  whatever the result. The `acceptance` check already pushes the same entries at every level from C (line 479). The
  gate lists an entry once (`unknownOnce`, line 526), so the second push adds no line.
- `check('independence', …)` is called once. At B and C it gets the reviewer half. At A it gets the stronger of the two
  halves in the order `finding`, `unknown`, `pending`, `pass`, with the detail "<reviewer detail>; human owner: <owner
  detail>".
The owner half runs in both the placer and the no-placer paths: an approved deciding review exists in both
(LLR-049, "When it is evaluated"). Options: (a) one check with two halves (recommended, LLR-049); (b) a separate check
named `human owner`. Option (b) is simpler to write but is not what LLR-049 specifies. Its finding id
`<T>:independence:human owner` would also no longer name the check it belongs to.

Decision D-4: the warning of LLR-050 is computed right after the independence check, in `evaluateGate`. The condition
is `BA && f.currentCandidate !== undefined && approved === undefined`: the case where `independence` reads `not
evaluated` for "no approved review for the current candidate". The reviewer's assignment is
`f.assignments === undefined ? unassigned : resolveAssignment(f.assignments, 'reviewer')`.
- Unassigned → push `{ record: 'process/input/assignments.md', key: 'reviewer (Default column)' }`. The path is built
  from `INPUT_DIR` of `core/layout`.
- Each builder run with no readable model → push `Model` for it. `unknownOnce` folds the entry with D-2's, which
  cannot be pushed in the same run anyway: D-2 pushes only when an approved review exists.
- Assigned, and the newest builder run whose `modelOf` equals the assignment's model (lower-cased) → one line in
  `warnings`, the text of LLR-050.
Options: (a) inside `evaluateGate` (recommended); (b) in `tools/gate`. Option (b) puts a comparison of models, which is
policy, in the tool, and its tests would need a repository.

Decision D-5: the test fixture gives the reviewer another model. In `src/tools/gate.test.ts`, `builderRun(conversation,
model = 'm')` and `reviewerRun(conversation, role, model = 'n')` take the model as a parameter, and the passing
fixture's review reads `Reviewer: codex/n`. Then every existing test at B and A (§2) passes the independence check as
it did before, and no existing expectation changes. At C the model is not compared, so nothing at C changes (LLR-048
P-1). Options: (a) change the defaults (recommended); (b) keep `m` and change the expectation of line 114 and the
others. Option (b) makes the passing fixture a same-model review at B, which is a planted defect, not a passing task.
The new tests (Verification below) write a second builder run as `T-9-builder-2.md` and an assignments file as
`process/input/assignments.md`, untracked after the fixture's commit, as the decisions are (ledger, T-004 round 1: a
committed human file that a test rewrites is an edit under `input/`).

Decision D-6: what stays out of this build. `PROCESS.md` §2's `Reviewer` row is the manager's correction (task.md,
disposition point 2), and `PROCESS.md` is not in `Files`. No `asdlc independence` command (disposition point 3). The
review record's `Reviewer` line is not read. `src/cli/asdlc.ts` does not change: the gate's output already prints
"## Warnings" and the unknown keys.

## Rejected alternatives

- Read the reviewer's model from the review's `Reviewer` line: it is the role's copy of a fact the run record holds
  (LLR-048, "What is not read").
- Compare `<provider>/<model>`: the same model reached through two providers would pass (LLR-048).
- Let `assignments.md` decide when no run record placed the review: an assignment is an intent, not a fact; LLR-050
  gives it a warning only.

## Preservation

- LLR-048 P-1 (C unchanged): the chain keeps cases 1, 2, 4, 7 and 8 at their place and with their words. Cases 3, 5
  and 6 and the B/A listing are behind `BA`. The tests at lines 155–166 and 548–582 run unchanged.
- LLR-048 P-2 (planted suite and format cases at C): unchanged tests. The four format cases on the review record do not
  touch run records.
- LLR-048 P-3 (live B tasks pass): the live gate on T-036 and T-024 in a temporary clone after the build.
- The B and A tests at §2 lines 114, 868, 901 and 979 pass with D-5's fixture, with no change to an expectation. The
  test at line 979 sets level A with no `human review` decision. It reads the `level` check only, so the new owner
  half finding does not touch it.
- The other gate checks: `independence` is not a prerequisite of any other check, and its new code reads only facts
  that are already gathered, plus `assignments`.

## Expectations that change, and why

None is planned. D-5 changes the fixture's reviewer model, not an expectation. If the build finds a test whose
expectation must change, the report names it with its reason.

## Verification

- Unit (`src/tools/gate.test.ts`, a new `describe('independence at B and A (T-026)')`), one test per oracle line of
  LLR-048, LLR-049 and LLR-050 and their corrections, through `runGate` on the temporary repository as the existing
  tests do. Same-model at B (`reviewed` → blocking; `built` → open; `--enforce` 1). Self-review before same-model.
  Provider not compared; case. Two builder runs. A; C unchanged. The format cases with `Model` missing or `unknown`, and
  an unreadable conversation with a readable same model. "Independence not shown" with a waiver. The newer `revise`
  after an older same-model approval, and the swap. The owner half: rules, case, spaces, no `human`, `T-90`, both
  halves, a damaged decision, both orders of A and B, `pending` at `built`, nothing at B. The warning and its unknown
  entries, at B with no review, at C, and with an approved review.
- Unit, `approvesHumanReview` directly in the same file: four rule strings.
- Preservation: `npm test`, `npm run typecheck` (EXECUTED, stored).
- Live (EXECUTED after the build, in a `T-026-*` temporary clone): `gate --task T-036`, `--task T-024` (pass, the
  detail names the model), `--task T-026` (no warning: the `Default` reviewer is `gpt-6.1-sol`, the builder runs
  `claude-opus-5-5`).

## Not decided here

- The words of the `PROCESS.md` row (the manager's, D-6).
- Whether a later task also checks the verifiers' independence (LLR-048, "Not in this rule").

## 2026-12-01 — correction (run T-026-builder-5, revise, after R-T-026-1)

R-T-026-1 asked for three changes, and the manager took them whole (task.md, disposition of R-T-026-1). They are one
class, closed by one rule in the independence block of `core/gate`. At B and A, every run or decision input the rules
could not read is listed first, whatever the verdict. An input that could not be read is a run file, or a `Role`,
`Model`, `Conversation` or `Rules` that is missing or reads `unknown`. Then a readable fact gives a finding. Otherwise
an unread input, or no builder model at all, gives `unknown`. Only then does the check pass. At C nothing changes. The
decisions above are corrected as follows; the rest stands.

- **D-1, added: a second new fact.** `GateFacts.unreadableRuns: readonly string[]` is required. It holds the paths
  under `tasks/<T>/runs/` that are listed but could not be read. `gatherFacts` gets them from `readRecords`, which is
  `records` with its failed reads kept. Before this, such a file was dropped, and the check could pass without it
  (change 1). The fact is read at B and A only.
- **D-2, corrected.**
  - At B and A, `roleAt` reads `Role: unknown` as no role. The placing run is then not a self-review on its role alone,
    and another such run is a possible builder, counted in `unclear` (change 2).
  - `listRunEvidence` lists the unreadable run files (key `(file could not be read)`), `Role: unknown`, builder runs
    without `Model`, and the placing run's `Model` and `Conversation`. It does so before the chain, in the no-placer
    path too (change 3).
  - Two cases come after case 6. A run file that could not be read gives `unknown`. No builder run at all gives
    `unknown` ("no builder run of <T> gives a model to compare") (change 1).
- **D-3, corrected.** The owner half reads `Rules: unknown` as no rule. Such a decision, when it names the task, makes
  the owner half `unknown` and is listed. A readable rule that does not approve still gives the finding (change 2).
- **D-4, corrected.** The warning block calls `listRunEvidence` in place of its own `Model` listing, so a run file
  that cannot be read is listed there too.

Not changed: C and D (LLR-048 P-1). The same weakness at C and in `acceptance` is F-039.

## 2026-12-01 — correction (run T-026-builder-6, revise, after R-T-026-2)

Two more instances of the rule of the correction above (task.md, disposition of R-T-026-2). No new fact.

- **D-2, the no-placer path.** At B and A, when no readable run record placed the review and a run file could not be
  read, the reviewer half is `unknown`: "no readable run record placed <review>; <files> could not be read and may
  have". The file is listed once, as before. The finding "independence not shown", and its waiver for a human review,
  remain for the case where every run file was read and none placed the review.
- **D-2, the listing.** At B and A, a builder run's `Conversation` that cannot be read is listed before the
  placing run is looked for, so the no-placer path lists it too. The LLR-050 warning block does not list it: the
  warning does not read conversations.
