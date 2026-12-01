Task: T-023

What was done: The challenger retained the compiler API, but required literal specifiers to remain limited to string literals unless the requirements are corrected. The challenger agreed with D-2, D-3, and D-4.

Checks the role says it ran:
- Re-executed the stored design probe with installed TypeScript 5.9.3. Output matched the stored results. Evidence: `process/verification/outputs/T-023/design-probe.txt`.
- Parsed string and backtick arguments in an in-memory TypeScript probe. The probe showed that `ts.isStringLiteral` accepts quoted strings but not backtick arguments, while the proposed predicate accepts both.
- Inspected task requirements, source, prior evidence, and the design record. The challenger reported that the runtime dependency move is authorized, the proposed core/tools placement follows existing boundaries, malformed-source diagnostics should remain visible, and the proposed facts are plain data.

Open items, stop conditions and DECISION_REQUIRED blocks, quoted:
- “If resolving constant templates is wanted, propose that behavior through the requirements process instead.”
- “No implementation tests were run or files changed.”
- “The required orientation command failed with `listen EPERM`; assessment continued from the supplied pack.”
- “The task context supplied no candidate digest, so it remains `unknown`.”

Claims a reviewer should verify: None stated without an evidence path.
