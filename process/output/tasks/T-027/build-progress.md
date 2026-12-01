# T-027 — build progress

## Round 1, specify (run T-027-builder-1), 2026-12-01

Baseline: HEAD 1ecda22. Already in the working tree before this run, not this run's work:
`process/output/tasks/T-027/status.md` (modified) and `process/output/tasks/T-027/runs/` (untracked), both written by
run-role.

Deliverables of this run (level B, purpose specify: the LLRs, then stop):

- `process/output/llr/LLR-051.md`: at B and A the trace gives HLR → LLR → code → test. HLRs from task.md `HLR`; LLRs
  by `Task`; code = the changed source files of LLR-041's change; tests = `Tests`. A link is a declared name
  (`textNamesId`). `asdlc trace` writes the chain table and a "Derived (reported upward)" section; C and D unchanged.
- `process/output/llr/LLR-052.md`: the derived items, listed at B and A: LLRs flagged derived, LLRs with no parent
  HLR of the task, changed code naming no requirement of the task, test cases with no requirement. The flag is the
  capital word `DERIVED` (system.md's "DERIVED PROPOSAL"). Test cases are jest `it`/`test` calls with their enclosing
  `describe` titles; a test case has a requirement when it names any existing LLR, task or HLR id.
- `process/output/llr/LLR-053.md`: the gate's `trace` check. At B, forward gaps are findings (`trace:hlr:<HLR>`,
  `trace:nocode:<LLR>`, plus LLR-011's); derived items are listed only. At A, unflagged unlinked items are findings too
  (`trace:test:<path>` — the planted defect —, `trace:code:<path>`, `trace:parent:<LLR>`).
- `process/verification/outputs/T-027/specify-baseline.txt`: the facts below.

No source file, test or prompt was changed in this run.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| T-026's changed source and test files and the T-026 requirement ids they name | `git diff --name-only --no-renames <T-026 Start commit> -- src` and `grep` of LLR-048…050, T-026 | — | `src/core/gate.ts` and `src/tools/gate.test.ts` name all three LLRs; `src/tools/gate.ts` names T-026 only inside "R-T-026-1" | EXECUTED | `process/verification/outputs/T-027/specify-baseline.txt` §1 |
| LLRs that hold "DERIVED PROPOSAL"; `Parent` values | `grep` over `process/output/llr/` | — | LLR-031 only; all 50 LLRs read `Parent: HLR-000` | EXECUTED | `process/verification/outputs/T-027/specify-baseline.txt` §2, §3 |
| `textNamesId` on "R-T-026-1 change 1", "(T-026)", "gate (T-004)" | `npx tsx` script importing `src/core/record.ts` | — | false, true, true | EXECUTED | `process/verification/outputs/T-027/specify-baseline.txt` §6 |
| Every test case of `src/tools/gate.test.ts` is inside `describe('gate (T-004)', …)` | `grep` of `it(`/`test(` before line 39; last line 1398 is the closing `});` | — | none before line 39 | EXECUTED | `process/verification/outputs/T-027/specify-baseline.txt` §4, §5, §7 |
| Today's trace and gate `trace` check of T-026 | `npx tsx src/cli/asdlc.ts trace --task T-026`; `gate --task T-026`, in a temporary clone of HEAD (removed) | level-C table, `pass` | level-C table, three LLRs linked to `src/tools/gate.test.ts`; `trace` `pass` | EXECUTED | `process/verification/outputs/T-027/specify-baseline.txt` §8 |

`npm test` and `npm run typecheck`: NOT RUN — no source changed in this run.

### Points for the manager

1. **The reverse direction is a finding at A only.** HLR-000 §10 and PROCESS.md §4 give "both directions" to A, and
   LLR-011 already says the reverse direction is A's. The task names the planted defect without a level; LLR-053 puts
   it at A, and at B lists the same items in the trace file without a finding. The other reading (a test with no
   requirement is a finding at B too) changes only LLR-053's "At B" paragraph; on this repository it would give no
   finding on T-026 (`specify-baseline.txt` §7).
2. **The `DERIVED` flag is a word in the text, not a header key.** No key is added to PROCESS.md §2.
3. **task.md has no `Tests` line.** The LLRs' oracles name `src/tools/gate.test.ts` and new unit tests; the manager
   adds the line when the files are known (after the design).
4. **Trace a task when it is built.** The change runs to the working tree (LLR-041); a task with a wide `Files` traced
   after later tasks will list their files as derived (at A, as findings). LLR-051 "Not in this rule" says so.

## Round 2, specify (run T-027-builder-2), 2026-12-01, after V-req-T-027-1

Baseline: HEAD d129131. Already in the working tree before this run, not this run's work:
`process/output/tasks/T-027/runs/T-027-builder-2.md` (untracked, written by run-role).

V-req-T-027-1 gave one finding, REQ-1: a "no LLR" row (and the `trace:hlr` finding) could state an absence when an LLR's
unreadable `Parent`, or a possible member, could give the link. The manager took it whole and froze the requirements
scope.

**The rule that closes the class** (LLR-051, correction of 2026-12-01): the trace states that a link is missing only
when every fact that could give that link was read; otherwise the step is `unknown`, names the facts not read, and
gives no finding.

Instances corrected, each by a dated entry appended to the record (no earlier text rewritten):
- LLR-051: HLR → LLR ("no LLR": unreadable `Parent` of a task LLR, possible member whose `Parent` names the HLR or
  cannot be read); LLR → code ("no code": an unreadable code item); "parent not an HLR of <T>" (unreadable `HLR` line).
- LLR-052: item 2 (unreadable `HLR` line); item 3 (a code item that names a possible member's id).
- LLR-053: `trace:hlr`, `trace:nocode`, `trace:parent`, `trace:code` follow the rule; readable findings elsewhere
  still given.
- Not changed: LLR → test ("no test"), which is LLR-011's rule and must stay unchanged at C (LLR-051 P-1); item 4 of
  LLR-052 (a test case's requirement is any existing requirement file, read by name).

Oracles added: an unreadable parent, a possible member naming the HLR, a possible member with an unreadable parent,
and the nearby complete-facts case that must still give "no LLR" / `trace:hlr:HLR-001` (as V-req-T-027-1 asks); one
each for the other instances.

### Checks

No command was needed for this round: the correction is to requirement text only, and its facts are the verifier's
record (`process/verification/reviews/V-req-T-027-1.md`) and the LLRs themselves. No source, test or prompt changed.
`npm test` and `npm run typecheck`: NOT RUN — no source changed.

## Round 3, design (run T-027-builder-3), 2026-12-01

Baseline: HEAD 77d0030 (after V-req-T-027-2, Result verified). Already in the working tree before this run, not this
run's work: `process/output/tasks/T-027/runs/T-027-builder-3.md` (untracked, written by run-role).

Deliverable: `process/output/design/DDD-007-trace-b-a.md`, eight decisions (D-1 a new `core/trace` for the B/A policy;
D-2 one required `GateFacts.traceDepth` value gathered by a new `tools/trace`; D-3 which file names are requirement ids;
D-4 test cases from the TypeScript syntax tree, the loader staying in `tools/depgraph`; D-5 a separate B/A branch in the
gate and `traceFileOf` for `asdlc trace`, the C code untouched; D-6 the passing fixture made B-ready without changing an
expectation; D-7 where the tests go; D-8 what stays out). No source, test or prompt changed.

One wording point for the reviewer and the manager (D-5): the gate's `pass` detail says "<n> derived items listed by
`asdlc trace` in …" instead of LLR-053's "listed in …", because the gate does not write the trace file.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Each accepted B task's LLRs are named by a changed source file | bash script: `git diff --name-only --no-renames <start> …` plus untracked, source files only, `grep -w <LLR>` | every LLR named | every LLR of T-023, T-024, T-025, T-026, T-035, T-036 named by at least one file | EXECUTED | `process/verification/outputs/T-027/design-probe.txt` §1 |
| B tasks without a start commit are before `built` | `grep '^State:'` of their `status.md` | before `built` | all 14 `proposed` | EXECUTED | `process/verification/outputs/T-027/design-probe.txt` §4 |
| Users of `traceLinks` / `renderTrace` | `grep -rln` over `src/` | gate files only | `src/tools/gate.ts`, `src/core/gate.ts` | EXECUTED | `process/verification/outputs/T-027/design-probe.txt` §5 |
| Fixture calls at B or A | `grep -c` of `setStatus(…'B'|'A')` in `src/tools/gate.test.ts` | — | 30 | EXECUTED | `process/verification/outputs/T-027/design-probe.txt` §6 |

The first run of the §1 script under zsh printed NONE for every LLR (zsh does not split an unquoted variable into
words); it was rerun under bash and the file holds the bash run only. `npm test` and `npm run typecheck`: NOT RUN — no
source changed.

## Round 4, implement (run T-027-builder-4), 2026-12-01

Baseline: HEAD 3373951 (state `designed`; DDD-007 with the manager's decision after C-T-027-1 and B-T-027-1 in
task.md). Already in the working tree before this run, not this run's work: `process/output/tasks/T-027/runs/T-027-builder-4.md`
(untracked, written by run-role).

### What was built

- `src/core/trace.ts` (new): the B/A policy (LLR-051, LLR-052, LLR-053 with their corrections). `traceAtDepth` gives the
  rows (HLR → LLR, LLR → code, LLR → test), the rule of absence, the derived items and the `DERIVED` flag;
  `depthFindings` the findings by level; `depthPassDetail` the `pass` detail; `renderDepthTrace` the B/A trace file.
  Ids are tested with `textNamesId` over the existing id set (D-3 as conceded in B-T-027-1); the LLR → test step is
  LLR-011's link, passed in (D-5, the manager's decision).
- `src/tools/trace.ts` (new): `gatherTraceDepth` reads the change (`changedFiles`), the changed source files through
  `readInside`, the test files of `Tests` ∪ the changed test files, and the three requirement folders; `testCasesOf`
  finds the test cases in the syntax tree (D-4).
- `src/core/gate.ts`: `GateFacts.traceDepth` (required, D-2); a B/A branch of the `trace` check before the C block, whose
  text is unchanged (D-5); `depthTraceOf` and `traceFileOf` (the file `asdlc trace` writes, by level).
- `src/tools/gate.ts`: `traceFacts` uses `readRecords` and also returns the LLR files that could not be read
  (B-T-027-1 on D-2; the C fields are the same); `gatherFacts` gathers `traceDepth`; `runTrace` writes `traceFileOf`.
- `src/tools/depgraph.ts`: `parseTypeScript`, the one parse configuration; `parseSources` is built on it, same results (D-4).
- `src/tools/impact.ts`: `changedFiles` exported, unchanged (D-8).
- `src/cli/asdlc.ts`: the usage line of `trace` (D-8).
- Tests: `src/core/trace.test.ts` (26 cases, pure), `src/tools/trace.test.ts` (5 cases, extraction),
  `src/tools/gate.test.ts` (D-6 fixture change; 9 new end-to-end cases; `passingTask` takes files to commit and a change
  made before the candidate is computed). No existing expectation was changed.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Baseline suite before any change | `npm test` | pass | 34 suites, 512 tests passed | EXECUTED | `process/verification/outputs/T-027/baseline-test.txt` |
| Baseline typecheck | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | `process/verification/outputs/T-027/baseline-typecheck.txt` |
| Suite after the change | `npm test` (through bash, exit kept) | pass | 36 suites, 552 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-027/test.txt` |
| Typecheck after the change | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | `process/verification/outputs/T-027/typecheck.txt` |
| The task's exit: `asdlc trace` at B on T-026 | `npx tsx src/cli/asdlc.ts trace --task T-026` in a temporary clone of HEAD with this run's `src/` change applied (removed) | level B title, LLR-048…050 linked to `src/core/gate.ts` and `src/tools/gate.test.ts`, `src/tools/gate.ts` derived | as expected; six code items under "Derived", `src/tools/gate.ts` among them | EXECUTED | `process/verification/outputs/T-027/live-trace-T-026.txt` |
| The gate's `trace` check on the accepted B tasks | `npx tsx src/cli/asdlc.ts gate --task <T>` for T-023, T-024, T-025, T-026, T-035, T-036, same clone | T-026 `pass` naming `src/core/gate.ts` (LLR-053 P-2) | T-026 `pass`; T-023, T-024, T-025, T-036 `pass`; T-035 `finding` `T-035:trace:nocode:LLR-046` (F-040) | EXECUTED | `process/verification/outputs/T-027/live-gate.txt` |
| The B trace of the other accepted B tasks | `npx tsx src/cli/asdlc.ts trace --task <T>`, same clone | — | every LLR row `linked` except T-035's LLR-046 `no code`; 319 entries "not flagged derived" | EXECUTED | `process/verification/outputs/T-027/live-trace-b-tasks.txt` |

The first baseline record has an empty `exit` line: zsh has no `PIPESTATUS`. The later runs went through bash.

### Requirements and evidence

- LLR-051 (links, the B file, unknowns, the rule of absence): PASS — `src/core/trace.test.ts` "LLR-051 …" and "LLR-051
  correction …" cases; `src/tools/gate.test.ts` T-027 block (B file, `nocode`, `Start commit: zzz`, unreadable LLR file,
  C byte-for-byte, unreadable `Level`); live T-026.
- LLR-052 (derived items, flag, test cases, correction): PASS — `src/core/trace.test.ts` "LLR-052 …", `src/tools/trace.test.ts`,
  the gate test "a changed test file not in Tests is read; a deleted one is not"; live T-026.
- LLR-053 (findings by level, severity, waiver, unknown, correction): PASS — `src/core/trace.test.ts` "LLR-053 …";
  `src/tools/gate.test.ts` planted defect at A (blocking, `--enforce` 1, open at built), DERIVED counterexample, B
  listing only, waiver. P-1 (C unchanged): the existing trace tests and the C byte-for-byte test pass. P-2: live T-026 `pass`.

### Open

- F-040: `textNamesId` does not take `LLR-nnn:`; accepted T-035 gets a new blocking `trace:nocode:LLR-046`; many test
  cases are listed at B; `src/core/trace.ts` is self-flagged. DECISION_REQUIRED in the finding.
- task.md has no `Tests` line yet: `src/core/trace.test.ts src/tools/trace.test.ts src/tools/gate.test.ts` (DDD-007 D-7),
  the manager's line.

## Round 5, revise (run T-027-builder-5), 2026-12-01, the manager's disposition of F-040

Baseline: HEAD 4fc4ddb (state `revise`). Already in the working tree before this run, not this run's work:
`process/output/tasks/T-027/runs/T-027-builder-5.md` (untracked, written by run-role).

The disposition (task.md, 2026-12-01): (1) `textNamesId` takes an id followed by `:` and then white space or the end of
the text; an id followed by `:` and another character still is not named; (2) the callers checked for a changed result
on this repository's records, the gate of every task before and after, stored; (3) then the step from LLR to test at
B and A uses `textNamesId` too, if the stored comparison shows no new finding.

### Changes

- `src/core/record.ts`: `textNamesId`'s look-ahead `(?![\w:/-]|\.\w)` becomes `(?![\w/-]|:(?!\s|$)|\.\w)`; its doc
  comment states the rule (the examples use fixture ids, so that the comment names no real requirement).
- `src/core/gate.ts`: `testLinksOf` computes the step from LLR to test with `textNamesId` over the `Tests` texts; the
  B/A branch gives `<T>:trace:<LLR-id>` from the depth's test step (one link set for the row and the finding). The C
  block and `traceLinks` are unchanged.
- `src/core/trace.ts`: the module and `TestLinks` comments say so.
- Tests: `src/core/record.test.ts` (16 cases of the rule, both sides); `src/tools/gate.test.ts` (2 cases: `LLR-901: …` in
  code and in a `describe` title links at B; a test file naming LLR-901 only as `R-LLR-901-1` gives `trace:LLR-901` at B
  and passes at C); `src/core/trace.test.ts`, one expectation changed: `// T-9: the helper` now names T-9, so the file is
  no longer listed under item 3 (the accepted behavior changed by the disposition); a case `// T-9:helper` keeps the
  listing.
- Records: LLR-051 correction (the rule and link 3 at B and A), LLR-052 note (the flag unchanged), DDD-007 correction
  (D-5), F-040 entry; the ledger.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| The gate of every task, before this round | `npx tsx gate-all.mts <clone>` (runs the shipped `runGate` on each of the 37 tasks, fixed clock) in a temporary clone of HEAD 4fc4ddb | — | 37 tasks evaluated | EXECUTED | `process/verification/outputs/T-027/revise-gate-before.txt` |
| The same after this round's `src/` change | the same, the clone with this round's `src/` files copied in | no new finding | 37 tasks evaluated | EXECUTED | `process/verification/outputs/T-027/revise-gate-after.txt` |
| Their comparison: exit, finding ids, trace result per task | `npx tsx compare.mts before.txt after.txt` | no new finding | 1 task changed: T-035 exit 1 → 0, `T-035:trace:nocode:LLR-046` gone; 0 new findings. The intermediate snapshot with only the `textNamesId` change gave the same result | EXECUTED | `process/verification/outputs/T-027/revise-gate-compare.txt` |
| `textNamesId` old against new over the other callers' inputs | `npx tsx names-diff.mts <repo>`: every decision, waiver and finding file × every task id | — | 3774 pairs, 6 differ, each a true mention ("for T-034:", "after T-002:") | EXECUTED | `process/verification/outputs/T-027/revise-names-diff.txt` |
| Suite | `npm test` (through bash, exit kept) | pass | 36 suites, 570 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-027/revise-test.txt` |
| Typecheck | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | `process/verification/outputs/T-027/revise-typecheck.txt` |
| The task's exit: `asdlc trace --task T-026` at B | same clone | level B, LLR-048…050 linked, derived items listed | as expected | EXECUTED | `process/verification/outputs/T-027/revise-live-trace-T-026.txt` |
| The B trace of the other accepted B tasks | `npx tsx src/cli/asdlc.ts trace --task <T>`, same clone | — | every LLR row `linked`; 144 entries "not flagged derived" (319 in round 4) | EXECUTED | `process/verification/outputs/T-027/revise-live-trace-b-tasks.txt` |

The two helper scripts were kept in a temporary folder and removed with the clone; each stored output states its
command. The first full suite run of this round failed one test, the expectation named above; it was changed for the
reason given, and the stored run is the second.

### Not changed

- F-040 point 3: `src/core/trace.ts` still reads "flagged derived" (the word is in its own rule); the disposition does not
  name it.
- `impact`: F-012 ("after T-002:") is now related to T-002; it shows at the next `asdlc impact` run for T-002, which
  the gate does not run.

## Round 6, revise (run T-027-builder-6), 2026-12-01, after R-T-027-1

Baseline: HEAD 9d605ac (state `revise`). Already in the working tree before this run, not this run's work:
`process/output/tasks/T-027/runs/T-027-builder-6.md` (untracked, written by run-role).

The disposition (task.md): R-T-027-1 changes 1 to 4, taken whole; level C unchanged; nothing beyond these four. Change 5
of the review (a non-ASCII letter next to `DERIVED`) is not in the disposition and was not built.

### The rule that closes each class

1. A header that reads `unknown` is an unread key at B and A; the B/A trace chooses the task's LLRs from every LLR file
   read, before any filter by `Task`.
2. One read outcome per file (text, confirmed absence, reason it could not be read) decides the row, the finding and the
   count; only a confirmed absence is "missing", only an established entry is counted.
3. One rule for a declared id through the B/A chain: `textNamesId` on the readable value of `Task` and `Parent`, the
   file name without `.md` as the LLR id; `traceLinks` (C) is never called at B and A.
4. One spelling per path (`repoPath`, on `foldPath`) before any union or key.

### Changes

- `src/core/trace.ts`: the facts carry `testFiles` (one read per path) and `llrRecords`; `traceAtDepth` chooses the
  members and reads `Tests`; `Parent` and `Task` by `textNamesId`; `llrIdOfPath` is the file name without `.md`;
  `repoPath`; `depthFindings` gives LLR-011's findings on these links and makes an unread changed source `unknown` at B
  and A; `derivedCount` counts established entries; cells of an unknown step read `unknown`.
- `src/core/gate.ts`: the B/A branch takes every finding from `depthFindings`; `traceLinks` runs on the C path only (the
  C block's lines are unchanged, now inside an `else`); `testLinksOf` removed.
- `src/tools/gate.ts`: `traceFacts` also returns every LLR file read (`llrRecords`); both callers pass it on.
- `src/tools/trace.ts`: one guarded read per `repoPath`; a changed test whose existence check failed is kept, with its
  reason.
- Tests: `src/core/trace.test.ts` (the helper builds the new facts; one fixture call given the `byLlr` of the trace above
  it, because `depthFindings` now also gives `trace:<LLR>`; 10 new cases); `src/tools/gate.test.ts` (5 new cases at the
  gathering boundary, on the git fixture). No other expectation changed.
- Records: LLR-051, LLR-052, LLR-053 and DDD-007 dated entries; the ledger.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Suite | `npm test` (through bash, exit kept) | pass | 36 suites, 585 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-027/revise2-test.txt` |
| Typecheck | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | `process/verification/outputs/T-027/revise2-typecheck.txt` |
| The gate of every task, before and after this round's `src/` change | `npx tsx gate-all.mts <clone>` before and after, then `npx tsx compare.mts before.txt after.txt` (temporary clone, fixed clock) | no new finding | 37 tasks, 0 changed, 0 new findings (65 findings before and after) | EXECUTED | `process/verification/outputs/T-027/revise2-gate-compare.txt` (snapshots `revise2-gate-before.txt`, `revise2-gate-after.txt`) |
| The task's exit: `asdlc trace --task T-026` at B | same clone | level B, LLR-048…050 linked, derived items listed | as expected, the same rows as round 5 | EXECUTED | `process/verification/outputs/T-027/revise2-live-trace-T-026.txt` |
| The B trace of the other accepted B tasks | `npx tsx src/cli/asdlc.ts trace --task <T>`, same clone | every LLR row linked | every LLR row linked; 144 entries "not flagged derived", as in round 5 | EXECUTED | `process/verification/outputs/T-027/revise2-live-trace-b-tasks.txt` |

The two helper scripts live in a temporary folder, removed with the clone; each stored output names its command.

### Not changed

- R-T-027-1 change 5 (non-ASCII letters next to `DERIVED`): not in the disposition.
- At C, `traceLinks` still builds `\b<id>\b` from an LLR id without escaping it; an LLR file named with a
  regular-expression character still fails at C. LLR-011 P-1 keeps C unchanged; the B/A path no longer calls it.
- F-040 point 3 (`src/core/trace.ts` reads "flagged derived").
- task.md still has no `Tests` line (the manager's).

## Round 7, revise (run T-027-builder-7), 2026-12-01, after R-T-027-2

Baseline: HEAD 4d0ade4 (state `revise`). Already in the working tree before this run, not this run's work:
`process/output/tasks/T-027/runs/T-027-builder-7.md` (untracked, written by run-role).

The disposition (task.md): three corrections, all taken; scope frozen.

### The rule that closes each class

1. A path that is absolute or leaves the repository is reported as written and never read (`insideRepository`); no
   other file's text is credited to it.
2. `Tests` is read by one B/A rule before any file is opened (`testsListedAtDepth`, used by `tools/trace` and
   `core/trace`); each B/A trace path is read once; the level-C read of the `Tests` texts runs only when the trace is
   not the B/A one (`depthLevelOf`).
3. A cell of linked files reads the files, `unknown` when its step is unknown, `none` only when the files were read —
   for a possible member's row as for a member's (`linkCell`).

### Changes

- `src/core/trace.ts`: `insideRepository`, `testsListedAtDepth` (used by `traceAtDepth`); a possible member carries its
  test step and its cell uses `linkCell`.
- `src/core/gate.ts`: `depthLevelOf`; `traceFileOf` uses it.
- `src/tools/gate.ts`: `traceFacts` skips the `Tests` texts at B and A; `gatherFacts` and `runTrace` pass the task record's
  text to `gatherTraceDepth`.
- `src/tools/trace.ts`: the listed paths come from `testsListedAtDepth`; a path outside the repository is recorded
  unread and not passed to `readInside`.
- Tests: `src/core/trace.test.ts` (3 cases); `src/tools/gate.test.ts` (3 cases at the gathering boundary; `gatherFacts`
  imported for the read check). No existing expectation changed.
- Records: LLR-051, LLR-053 and DDD-007 dated entries; the ledger.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Suite | `npm test` (through bash, exit kept) | pass | 36 suites, 591 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-027/revise3-test.txt` |
| Typecheck | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | `process/verification/outputs/T-027/revise3-typecheck.txt` |
| The gate of every task, before and after this round's `src/` change | `npx tsx gate-all.mts <clone>` before and after, then `npx tsx compare.mts before.txt after.txt` (temporary clone, fixed clock) | no new finding | 37 tasks, 0 changed, 0 new findings (65 findings before and after) | EXECUTED | `process/verification/outputs/T-027/revise3-gate-compare.txt` (snapshots `revise3-gate-before.txt`, `revise3-gate-after.txt`) |
| The task's exit: `asdlc trace --task T-026` at B | same clone | level B, LLR-048…050 linked, derived items listed | the same body as round 6, byte for byte (`diff` of the two outputs without their first line) | EXECUTED | `process/verification/outputs/T-027/revise3-live-trace-T-026.txt` |
| The B trace of the other accepted B tasks | `npx tsx src/cli/asdlc.ts trace --task <T>`, same clone | every LLR row linked | every LLR row linked; 144 entries "not flagged derived", as in round 6 | EXECUTED | `process/verification/outputs/T-027/revise3-live-trace-b-tasks.txt` |

The two helper scripts live in a temporary folder, removed with the clone; each stored output names its command.

### Not changed

- F-040 point 3, R-T-027-1 change 5, the unescaped C matcher: as recorded in round 6.
- task.md still has no `Tests` line (the manager's).

## Round 8, revise (run T-027-builder-8), 2026-12-01, after R-T-027-3

Baseline: HEAD d273680 (state `revise`). Already in the working tree before this run, not this run's work:
`process/output/tasks/T-027/runs/T-027-builder-8.md` (untracked, written by run-role).

The disposition (task.md): one line, the residual of R-T-027-2 change 1. The rule: the folding result decides whether
a path is inside the repository (`insideRepository` returns false for an absolute path and for one `foldPath` cannot
fold inside), not the start of its spelling.

### Changes

- `src/core/trace.ts`: `insideRepository` uses `foldPath`.
- `src/core/trace.test.ts`: `./../a.test.ts` and `sub/../../a.test.ts` are outside, `sub/../src/a.test.ts` is inside.
- `src/tools/gate.test.ts`: one case at the gathering boundary — both escaping spellings are recorded "not a path inside
  the repository … not read" (no lookup), the check `unknown`, no trace finding; `sub/../src/a.test.ts` links.
- Records: LLR-051 dated entry.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Suite | `npm test` (through bash, exit kept) | pass | 36 suites, 592 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-027/revise4-test.txt` |
| Typecheck | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | `process/verification/outputs/T-027/revise4-typecheck.txt` |
| The gate of every task, before and after | `npx tsx gate-all.mts <clone>` before and after, then `npx tsx compare.mts` (temporary clone, fixed clock) | no new finding | 37 tasks, 0 changed, 0 new findings | EXECUTED | `process/verification/outputs/T-027/revise4-gate-compare.txt` |
| The task's exit: `asdlc trace --task T-026` at B | same clone | the same body as round 7 | the same, byte for byte (`diff` without the first line) | EXECUTED | `process/verification/outputs/T-027/revise4-live-trace-T-026.txt` |

The failure before the fix is the reviewer's reproduction (R-T-027-3: one lookup and five false findings for
`./../example.test.ts`); this run did not reproduce it on the old code.
