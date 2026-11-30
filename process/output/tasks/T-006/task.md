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
