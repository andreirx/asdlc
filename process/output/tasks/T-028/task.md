# T-028 — coverage of changed lines at B, decision coverage at A

HLR: HLR-000
Depends on: T-005
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §10: test evidence at B adds coverage of changed lines; at A decision coverage of changed code. The coverage-verifier role writes its record; outputs go under `process/verification/coverage/`. Exit: for a task of this repository the changed lines and which of them a test ran are stored, and the gate reads the coverage verification at B.
