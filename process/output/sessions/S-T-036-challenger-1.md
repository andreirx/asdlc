Task: T-036

What was done: The run assessed DDD-005 against source, tests, corrected LLR-047, and stored probes. It agreed with D-1, D-3, and D-5; challenged D-2, D-4, and D-6; and reported the required path-rule decision block with three options and a recommendation.

Checks the role says it ran:
- The npm orientation command failed because `tsx` could not create its IPC socket. Direct execution with `node --import tsx src/cli/asdlc.ts orient --role challenger --task T-036` succeeded and matched the delivered six-file pack.
- The exported `inside` function was executed through `node --import tsx`; its results for five path spellings were recorded in the run record.
- Prompt/template comparisons showed no differences.

Open items and stop conditions: “DECISION_REQUIRED — clarify the existing path rule before implementing D-2.” The run recommended the resolved-containment rule with an explicit requirements disposition. No implementation tests were run. Stored design probes were inspected, not independently recreated.

Claims a reviewer should verify: None stated without an evidence path. The run reports that no files were edited.
