# T-006 — Assurance expansion

HLR: HLR-000
Depends on: T-005
Files: src/
Must not change: process/input/

depgraph, level, impact, B/A checks, config-parity, failure modes, clean, viewer integration — each as its own bounded task cut from this one when T-005 is accepted.

## 2026-11-30 — the level-B checks named one by one (appended by the manager)

The owner's word: `process/input/human-2026-11-30-21-47.txt` (gap 6 of the manager's comparison). "B/A checks" in
the line above stands for these, each from the brief; when this task is cut into tasks, each one is in a task:
- `independence`: author and reviewer differ as the level requires, from `assignments.md` and the run records (§12).
- Requirements verification by the req-verifier role at B and A (§10 table).
- Coverage of changed lines at B, decision coverage at A, with the coverage-verifier role and
  `process/verification/coverage/` (§10 table, §5).
- The trace from HLR to LLR to code to test at B, both directions at A, unlinked items listed as derived (§10, §12).
- Design note, with challenge and rebuttal, as the exit criterion of `designed` (§10, §16).
- The planted defects of §12 that the level-C gate does not have: a test with no requirement, a level too low, a
  flag undefined for one product, a failure mode with no detection, a review that skips an impact-set item.

## 2026-12-01 — cut into tasks (the manager)

T-005 is accepted. T-006 is cut into T-023 to T-034, each level B (DEC-002): T-023 depgraph; T-024 level; T-025
impact and the gate's impact-set check; T-026 independence; T-027 trace at B and A; T-028 coverage; T-029
config-parity; T-030 failure modes; T-031 the gate at B and A, `--enforce` and the whole planted suite; T-032 clean;
T-033 view; T-034 the level-B re-verification of run-role, the gate and trace. Every item of the list above is in
one of them: independence T-026; requirements verification and the design note with challenge and rebuttal T-031;
coverage T-028; trace T-027; the planted defects T-024, T-025, T-027, T-029, T-030, collected in T-031.

Level B while its own checks are being built: each task runs the level-B activities whose role or tool exists at
that time; what does not exist yet is named in the task's record as not verified, and T-034 comes back to it.
Nothing stops for it (DEC-012). T-006 itself holds no work; it closes when T-023 to T-034 are closed.
