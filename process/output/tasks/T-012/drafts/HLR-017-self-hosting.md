# HLR-017 — asdlc runs on its own process, at level B

The requirement. The `asdlc` repository runs on its own process. Its work is at level B, because asdlc will be
carried into many repositories.

Decision `DEC-002` lowers this for a stated time: asdlc's tasks run at level C, with the owner's merge gate on every
task, until the task that delivers the level-B tools; that task and every task after it are level B.

## Acceptance

The work on the `asdlc` repository is recorded as tasks under its own `process/output/tasks/`, each with the
activities that its level requires (HLR-006). A task of asdlc below level B names the decision that lowered it.

## Sources

HLR-000 §13 item 4. `human-2026-11-30-17-56.txt` (asdlc is at level B because it will be carried into many repos);
`human-2026-11-30-18-16.txt` and decision `DEC-002`.
