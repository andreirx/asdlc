# T-030 — failure modes: the file is read, and a mode with no detection is a finding

HLR: HLR-000
Depends on: T-023
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §10 (Failure modes): `process/input/failure-modes/<module>.md` is read; a module's level is the worst severity its failure modes reach; a detection names a test and appears in the trace; a failure mode with no detection is a finding the gate reports (planted defect). Agents never write the file. Exit: a fixture module with one undetected failure mode gives the finding.
