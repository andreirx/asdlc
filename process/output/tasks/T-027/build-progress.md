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
