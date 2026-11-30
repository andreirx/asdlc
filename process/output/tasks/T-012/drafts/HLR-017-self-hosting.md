# HLR-017 — asdlc runs on its own process, at level B

The requirement. The `asdlc` repository runs on its own process. Its work is at level B, because asdlc will be
carried into many repositories.

Decision `DEC-002` lowers this for a stated time. Until T-006 delivers the level-B tools, asdlc's tasks run at level
C, with the owner's merge gate kept on every task. T-006 itself and every task after it are level B. T-006
re-verifies `run-role`, the gate and the trace tool at level B before asdlc is installed anywhere else.

## Acceptance

The work on the `asdlc` repository is recorded as tasks under its own `process/output/tasks/`, each with the
activities that its level requires (HLR-006). A task of asdlc below level B is from before T-006 and names `DEC-002`;
its merge has the owner's approval. asdlc is not installed into another repository before the records of T-006 show
`run-role`, the gate and the trace tool verified again at level B.

## Sources

HLR-000 §13 item 4. `human-2026-11-30-17-56.txt` (asdlc is at level B because it will be carried into many repos);
`human-2026-11-30-18-16.txt` and decision `DEC-002` (option 1, whole).
