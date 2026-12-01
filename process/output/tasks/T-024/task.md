# T-024 — level: proposes an assurance level with reasons

HLR: HLR-000
Depends on: T-023
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §10 and §12: `level` proposes a task's level from failure-mode severity where a failure-modes file exists, otherwise from dependency reach, plus the rules of `input/levels.md`, and gives its reasons. The gate reports a level too low for a change that crosses a module boundary (planted defect). Exit: `asdlc level --task` on a task of this repository; the planted defect is reported.

## 2026-12-01 — the manager: disposition of F-030

1. `levels.md` rules 3 and 4: the builder's reading stands for now (rule 3: two touched modules or more, or a touched
   module used by another module; rule 4: one module, a file of it imports a touched file). `levels.md` is the
   owner's file; the question is put to the owner, and the wording changes only as the owner states it.
2. The `Severity` key: the manager added the row to PROCESS.md §2 in both copies.
3. Product boundaries (rule 2): not judged by the tool, as LLR-038 says; the form of a product list is decided when
   T-029 needs products.
4. T-013, T-020, T-021: DEC-019 records level C for them under DEC-002's ruling. T-006's record is raised to B.
