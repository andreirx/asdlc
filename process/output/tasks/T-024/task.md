# T-024 — level: proposes an assurance level with reasons

HLR: HLR-000
Depends on: T-023
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §10 and §12: `level` proposes a task's level from failure-mode severity where a failure-modes file exists, otherwise from dependency reach, plus the rules of `input/levels.md`, and gives its reasons. The gate reports a level too low for a change that crosses a module boundary (planted defect). Exit: `asdlc level --task` on a task of this repository; the planted defect is reported.
