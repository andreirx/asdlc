# T-026 — independence: author and reviewer differ as the level requires

HLR: HLR-000
Depends on: T-005
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §12: `independence` checks from `input/assignments.md` and the run records that author and reviewer differ as the level requires (C: separate session; B: a different model, or a human; A: independent reviewer and a human owner). Exit: the gate's independence check holds at B and A; a self-review and a same-model review at B are reported.

## 2026-12-01 — the manager: disposition of F-038

1. At level A the human owner of a review is shown by a decision whose `Rules` hold `gate <T> human review approved`
   (the builder's recommended option; the same form as the merge rule).
2. The `Reviewer` row of PROCESS.md §2: the manager corrects it in both copies when this task is built, to name the
   tool that reads the key then.
3. No separate `independence` command: the gate's `independence` check is the `independence` tool of HLR-000 §12.
   `asdlc gate` prints it; a second command would print the same lines.

## 2026-12-01 — the manager: disposition of R-T-026-1

Three required changes, each reproduced by the reviewer, each inside LLR-048 to LLR-050; all taken whole:
(1) a builder run record that cannot be read, or no builder-model evidence at all, gives `unknown` at B and A, not
`pass`; (2) an explicit `unknown` role or rule is unknown, not a known value; (3) unreadable evidence is listed also
when a readable fact decides the result. First cycle. Nothing beyond these three.
