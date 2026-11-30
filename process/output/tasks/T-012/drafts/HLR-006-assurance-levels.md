# HLR-006 — The assurance level sets how much process a task needs

The requirement. The level of a task is set by the consequence of failure. The levels are named A to D. `level`
proposes a level, with its reasons, from failure-mode severity where a failure-modes file exists (HLR-015),
otherwise from dependency reach, plus the rules in `process/input/levels.md`. A human may raise the level freely.
Lowering it needs a recorded decision. The highest level touched governs the task.

The level sets the activities of the task:

| Activity | D: isolated, reversible | C: one module | B: crosses modules | A: crosses products, data, or irreversible |
| --- | --- | --- | --- | --- |
| Task record with acceptance criteria | yes | yes | yes | yes |
| Link to an HLR | optional | yes | yes | yes |
| LLRs | no | brief | full | full, human-approved |
| Design note | no | no | yes | yes, with rejected alternatives, human-approved |
| Challenge and rebuttal of design decisions | no | no | yes, when the note lists decisions | yes |
| Must-not-change list | no | yes | yes | yes |
| Review | sampled | one reviewer, separate session | reviewer on a different model, or a human | independent reviewer and a human owner |
| Requirements verification | no | no | yes | yes, independent |
| Traceability | no | task to test | HLR to LLR to code to test | both directions, derived requirements reported upward |
| Test evidence | tests run | requirement-based tests | plus coverage of changed lines | plus decision coverage of changed code and a run in the real environment |
| Deactivated code and config parity | no | no | yes | yes |
| Human gate | none | at merge | at design and merge | at requirements, design and merge |

This table says how much; the mechanism of a row belongs to the requirement that names it (the review to HLR-007,
the trace to HLR-025, config parity to HLR-026, the states that a level skips to HLR-022).

## Acceptance

`level` prints a proposed level for a change and the reasons. A task whose level was lowered names the decision
that lowered it. A task accepted at a level shows the activities of that level's column. The planted case that shows
the gate reports a level too low for a change that crosses a module boundary is listed in HLR-011.

## Sources

HLR-000 §1 (how much process a task needs for its assurance level); §5 (`levels.md`, `decisions/`); §10 (the first
paragraph and the table); §12 (`level`); §16 (levels are named A to D; challenge and rebuttal at B and A, F-002).
`human-2026-11-29-21-08.txt` (F002 - b).
