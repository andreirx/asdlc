Rules: level T-001 = C, level T-002 = C, level T-003 = C, level T-004 = C, level T-005 = C, level T-007 = C, level T-008 = C, level T-009 = C, level T-010 = C

2026-11-30. Question: asdlc is carried into many repositories, so by the consequence of failure its work is level B
(the owner, human-2026-11-30-17-56.txt). The level-B tools (coverage of changed lines, HLR-level trace, config
parity, the dependency graph, failure modes) are part of T-006 and do not exist yet. How do asdlc's tasks run until
then? Options considered: (1) at level C until T-006 delivers the level-B tools, with the owner's merge gate kept on
every task, and T-006 re-verifies run-role, the gate and the trace tool at level B before asdlc is installed anywhere
else; (2) at level B now, with the missing activities recorded as gaps on each task; (3) at level B only for tasks
that change what is installed into other repositories. Ruling: option 1 (the owner answered "1",
human-2026-11-30-18-16.txt). Reason: work keeps moving and what is not yet verified is stated in a record. This lowering ends
with T-006: T-006 itself and every task after it are level B. Transcribed by the manager from the question it put to
the owner and the owner's answer.
