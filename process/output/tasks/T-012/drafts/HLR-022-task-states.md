# HLR-022 — Task states and transitions

The requirement. A task has a state, held in its `status.md`. The states are `proposed`, `specified`, `designed`,
`built`, `reviewed`, `verified`, `accepted`, plus `revise`. Lower levels skip states, as the table of HLR-006 gives.
Each transition has an exit criterion that `gate` evaluates. Challenge and rebuttal are an exit criterion of
`designed` where the table of HLR-006 asks for them.

What happens to a task that cannot advance is HLR-009.

## Acceptance

One level-C task runs end to end on the sample repository, with every artifact in its place.

## Sources

HLR-000 §5 (`status.md`; `PROCESS.md` holds the transitions); §11 (first paragraph); §14 criterion 3; §16 (challenge
and rebuttal are an exit criterion of `designed`, F-002).
