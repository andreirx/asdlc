Task: T-024

What was done: The req-verifier reported that requirements were not ready for implementation and recorded findings REQ-1 through REQ-5, including a `DECISION_REQUIRED` block for the disputed dependency-reach policy.

Checks the role says it ran:
- Orientation via `node --import tsx src/cli/asdlc.ts orient --role req-verifier --task T-024` succeeded. The npm form failed because the sandbox denied creation of tsx's IPC socket.
- The verifier inspected the delivered pack, `PROCESS.md`, the task record, referenced dependency requirements, `levels.md`, F-029, F-030, and relevant decisions. It did not inspect source, diffs, or tests.
- No implementation verification was performed. No file was written by the run; the runner publishes the requirements-verification record.

Open items and stop conditions:
- REQ-1: define how prospective source modules in new directories contribute to task scope; add the missing oracle.
- REQ-2: keep missing per-mode severity visible; add the missing oracle.
- REQ-3: resolve the dependency-reach direction through the required authority record before treating the disputed classification as settled.
- REQ-4: correct the live T-013 expectation to account for DEC-019.
- REQ-5: correct live expectations for T-013, T-020, T-021, and T-006; retain the isolated planted-defect fixture.
- Requirements remain not ready for implementation.

Claims a reviewer should verify: None stated without an evidence path.
