# HLR-025 — Traceability of requirements, code and tests

The requirement. Each low-level requirement is linked to a high-level requirement. `trace` gives the links between
requirements, code and tests, and lists anything unlinked as derived. The generated trace matrix is under
`process/verification/trace/`. How far the trace must reach at each level is the Traceability row of the table in
HLR-006.

## Acceptance

For a task, `trace` prints the requirement, code and test links, and a test or code with no requirement is listed
as derived. The planted cases that show the gate reports a requirement with no test, and a test with no requirement
that is not flagged as derived, are listed in HLR-011.

## Sources

HLR-000 §5 (`llr/`: each linked to an HLR; `verification/trace/`); §12 (`trace`; the first two planted defects).
