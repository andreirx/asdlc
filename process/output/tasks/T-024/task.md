# T-024 — level: proposes an assurance level with reasons

HLR: HLR-000
Depends on: T-023
Files: src/
Must not change: process/input/
Tests: src/core/level.test.ts src/tools/gate.test.ts src/tools/level.test.ts

Cut from T-006. HLR-000 §10 and §12: `level` proposes a task's level from failure-mode severity where a failure-modes file exists, otherwise from dependency reach, plus the rules of `input/levels.md`, and gives its reasons. The gate reports a level too low for a change that crosses a module boundary (planted defect). Exit: `asdlc level --task` on a task of this repository; the planted defect is reported.

## 2026-12-01 — the manager: disposition of F-030

1. `levels.md` rules 3 and 4: the builder's reading stands for now (rule 3: two touched modules or more, or a touched
   module used by another module; rule 4: one module, a file of it imports a touched file). `levels.md` is the
   owner's file; the question is put to the owner, and the wording changes only as the owner states it.
2. The `Severity` key: the manager added the row to PROCESS.md §2 in both copies.
3. Product boundaries (rule 2): not judged by the tool, as LLR-038 says; the form of a product list is decided when
   T-029 needs products.
4. T-013, T-020, T-021: DEC-019 records level C for them under DEC-002's ruling. T-006's record is raised to B.

## 2026-12-01 — the manager: disposition of V-req-T-024-1

REQ-1 (a new source directory names no module and drops out of the scope), REQ-2 (a failure mode with no severity
line beside a readable one gives an exact result), REQ-4 and REQ-5 (the live expectations predate DEC-019 and
T-006's level B): taken whole; the builder corrects LLR-036, LLR-037, LLR-039 and LLR-040.
REQ-3 (the direction of rule 3: `levels.md` says "fan-out of the touched files", LLR-038 uses the modules that depend
on a touched module; HLR-000 §10 says "dependency reach" and walks dependents): this is a difference between two of
the owner's texts and is the owner's to settle. It is asked. LLR-038 is not changed until the answer; T-024 waits at
`specified` for it after this correction round. Other tasks continue.

## 2026-12-01 — the manager: F-031 is ruled (DEC-020)

A failure mode opens with a Markdown heading (`##` or deeper) and its section holds one `Severity` line. LLR-037 is
corrected to that: the worst severity is exact when every section has one readable line; a section without one is
named and makes the result "at least". The builder makes this correction with the answer to REQ-3.

## 2026-12-01 — the manager: REQ-3 is ruled (DEC-021)

The owner: dependents. `levels.md` rule 3 now reads "(it touches two modules or more, or another module uses a
touched module)", which is LLR-038's reading. The module question of F-029 needs no ruling: LLR-037 keeps the file it
reads and says so. The builder corrects LLR-037 for DEC-020 (headings) and the dated notes of LLR-038, then the
req-verifier runs again.

## 2026-12-01 — the manager: disposition of V-req-T-024-2

Four requirements pass. One finding, taken: REQ-6, a directory scope that contains an irreversible path proposes A
(LLR-038 matched only a scope equal to or below the item). Requirements scope frozen: the next verification confirms
this one and gives its result.

## 2026-12-01 — the manager: the design after challenge and rebuttal

C-T-024-1 agrees with six decisions and challenges one point of D-2; B-T-024-1 concedes it: the level input in the
gate's facts is required, and a failed read is an explicit fact. The builder implements DDD-003 with that correction
and appends it to DDD-003 as a dated entry. The human approval of the design is not asked now (DEC-012).

## 2026-12-01 — the manager: disposition of R-T-024-1

The required changes are taken whole; each was reproduced by the reviewer and each is inside LLR-036 to LLR-040:
(1) LF and CRLF files are read the same way; (2) a failed read is never evidence of absence, for `levels.md`, a
decision, a path's kind and `status.md`; (3) a lowering rule that names the task with an unreadable level is unknown,
not a finding, and every possible decision is listed whatever the verdict. The decision the reviewer asks: when
`levels.md` cannot be read, the proposal keeps what the other facts prove as a lower bound, possibly A, for a scope
that could match (the reviewer's recommended option). First cycle. Nothing beyond these.

Added to the entry above: R-T-024-1 has a fourth required change, also taken whole: (4) the output names the facts that explain the proposal — the failure-mode sections with their lines, and each unresolved import with its file and line — not only their count.

## 2026-12-01 — the manager: disposition of R-T-024-2

Changes 1, 2 and 4 of R-T-024-1 are confirmed. Three corrections remain, each a continuation of what was taken, each
small; all three taken: (1) a decision that names the task but states no readable lowering rule gives `unknown` and is
listed — the grammar that grants a lowering stays exact; (2) the gate's list of unknown keys names `Files` when the
level check could not read the scope; (3) "possibly A" applies only to a scope that could match an irreversible item.
Second cycle. Scope frozen: the next review confirms these three and gives its result; a further point becomes a
finding with its own task.
