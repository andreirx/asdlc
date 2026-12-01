# T-034 — run-role, the gate and the trace tool re-verified at level B

HLR: HLR-000
Depends on: T-031
Files: src/
Must not change: process/input/

Cut from T-006. DEC-002: before asdlc is installed anywhere else, T-006 re-verifies `run-role`, the gate and the trace tool at level B. Wanted: for the code of T-003, T-004, T-008, T-009, T-010, T-013, T-020 and T-021, the level-B activities that were not done at C — requirements verification, coverage of changed lines, HLR-level trace, impact-set review, independence — with their records. Exit: a record per activity; findings as tasks.

2026-12-01, the manager: also here — V-trace-T-027-1 TRACE-1: three bootstrap test cases of `src/core/record.test.ts` (lines 27, 33, 39) name no requirement; the verifier proposes to name HLR-000 in the suite title. And the trace of an old task lists source files of other tasks as derived, because its change is everything since its start commit.
