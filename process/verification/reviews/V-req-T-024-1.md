Result: findings
Verifier: codex/gpt-6.1-sol
Candidate: unknown

# Requirements verification — T-024

The requirements are not ready for implementation. The findings below concern the requirements and their acceptance oracles, not code.

Inspection covered the delivered pack, PROCESS.md, the task record, referenced dependency requirements, levels.md, F-029, F-030 and relevant decisions. No source, diff or tests were inspected. Orientation succeeded with `node --import tsx src/cli/asdlc.ts orient --role req-verifier --task T-024`; the npm form failed because the sandbox denied creation of tsx's IPC socket.

## LLR-036 — finding REQ-1: new source directories disappear from the judged scope

**Location:** “Which modules a path names” and “The touched modules.”

A file names a module only when its containing directory is already a graph module. Consequently, a scope containing two new source files in two new directories names no module before those files exist. The proposal can be D, although the authorized change spans two modules.

This conflicts with the stated purpose: judge what the task **may change**, not only the modules already present. The absent-file oracle covers a new file in an existing module but does not cover this case.

**Correction:** specify how prospective source modules contribute to the scoped change, or report the affected scope as unknown instead of establishing that it names no module. Add an oracle with two absent source files in two absent directories, alongside the existing-module and non-source counterexamples.

## LLR-037 — finding REQ-2: a missing severity within the file can produce an exact result

**Location:** “What is read” and “The module's severity.”

The rule detects malformed severity lines, but not a failure-mode entry with no severity line. Consider a file with two described modes: the first has `Severity: D`; the second has no severity. The specified result is exact D because there is one readable line and no unreadable line.

HLR-000 §10 requires the worst severity of **all** modes. Section 4 requires missing facts to remain unknown. The file does not establish that the second mode cannot raise the level.

**Correction:** distinguish the worst readable severity from a confirmed worst severity across all entries. Specify how missing per-mode severity remains visible without inventing an unapproved record format. Add an oracle containing a readable severity and a second mode with its severity omitted. Keep malformed-value and fenced-block cases.

The first-segment grouping also remains provisional under F-029; it must not be presented as the owner's settled module definition.

## LLR-038 — finding REQ-3: the reach policy contradicts the human-written rule

**Location:** “The reach rules,” especially rule 3.

`levels.md` explicitly says “fan-out of the touched files crosses a module boundary.” The proposed rule instead checks modules that **depend on** a touched module.

The fixture exposes a material difference: `src/d/y.ts` imports another module but has no importer. The oracle assigns D. The written fan-out rule assigns B.

F-030 identifies this ambiguity. The manager's task entry permits the proposed reading provisionally but also states that the owner's answer remains pending. It does not resolve the conflict with the human-written rule.

**DECISION_REQUIRED**

The decision is limited to the direction of dependency reach used by rules 3–5.

| Option | Reward | Risk and preservation impact | Verification |
|---|---|---|---|
| Apply the written fan-out rule | Preserves the current human-written wording | Changes the proposed classifications; reverse-impact classification is not the selected policy | Revise the affected fixture outcomes |
| Ratify the proposed dependent-based rule | Measures propagation to consumers | Changes the meaning of the recorded rule; requires the owner's words | Record the ruling and test both dependency directions |
| Defer the disputed classification | Avoids an unsupported definitive proposal | Leaves affected proposals unknown until the ruling | Test unknown output and non-failing gate treatment |

Do not treat the disputed classification as settled before the authority record resolves it.

## LLR-039 — finding REQ-4: the live comparison oracle uses a superseded decision set

**Location:** the live oracle for T-013.

The oracle expects “lower than the proposal, and no decision lowers it.” DEC-019 now explicitly contains `level T-013 = C`. Under this requirement's own comparison rule, the current result must name that lowering decision.

**Correction:** append a correction identifying the old result as historical and stating the current expected result. The command, deterministic-output, read-only and comparison rules otherwise have explicit oracles.

## LLR-040 — finding REQ-5: current live gate expectations conflict with recorded decisions

**Location:** the live oracle.

DEC-019 supplies lowering rules for T-013, T-020 and T-021. The task's dated disposition also states that T-006 was raised to B. The oracle still expects level findings based on absent lowering decisions and T-006 being C.

These are not valid current-tree acceptance outcomes.

**Correction:** append corrected live expectations: the three lowered tasks pass the level comparison through DEC-019; T-006 passes when its recorded and proposed levels are B. Preserve the isolated planted-defect fixture without a lowering decision so the required defect remains tested.

The gate's pass/finding/unknown mapping, waiver handling and unknown-key obligations are otherwise specific. Their acceptance remains dependent on correction of the scope, severity and policy findings above.

## Handoff

No implementation verification was performed. No file was written by this run; the runner publishes this record. These corrections serve HLR-000's goal of proportionate assurance without presenting incomplete or disputed evidence as a settled level.
