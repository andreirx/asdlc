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
