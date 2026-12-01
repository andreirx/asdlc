# T-031 — the gate at levels B and A, --enforce, and the whole planted suite

HLR: HLR-000
Depends on: T-024, T-025, T-026, T-027, T-028, T-029, T-030
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §11, §12, §14 criterion 4: the gate evaluates the exit criteria of B and A that level C does not have — requirements verification, the design note with challenge and rebuttal for `designed`, the human gates at design and requirements; `--enforce` fails only for real findings at the task's level. The planted suite holds all ten defects of §12 and the four format cases in one place. Exit: the gate reports every planted defect and fails none of the format cases.

2026-12-01, the manager: F-039 — at level C and in the `acceptance` check a key that reads `unknown` is taken as a value. It belongs here, with the format cases of the planted suite.
