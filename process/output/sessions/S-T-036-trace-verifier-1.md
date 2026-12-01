Task: T-036

What was done: The trace verifier read the trace output and assessed the requirement, preservation, implementation, test, documentation, and measurement links. The verifier inspected the changed code and tests, checked parity between repository and template prompts, and recorded limits on the assessment.

Checks the role says it ran:
- Diff and source inspection: verified trace links and hunk justifications. Evidence: `process/verification/trace/T-036.md` and the run record below.
- Prompt parity: repository and template prompt pairs compared equal.
- Test execution: not run; fixtures require filesystem writes in a read-only session.
- Size measurements: relied on stored evidence, not independently measured.

Open items, stop conditions and DECISION_REQUIRED blocks:
- “The generated report shows task-to-test and LLR-to-test links. Its heading says level C; T-036 is level B.”
- “Tests were not rerun because their fixtures require filesystem writes in this read-only session.”
- “The size results above are stored evidence, not independent measurements from this run.”

Claims a reviewer should verify: None stated without an evidence path.

Run record: `process/output/tasks/T-036/runs/T-036-trace-verifier-1.md`.
