Task: T-024

What was done: The rebutter reviewed C-T-024-1 on DDD-003 against HEAD 5abe7b9 and changed no files. The rebutter agreed with D-1 and D-3 to D-7, with conditions: D-3 rejects absolute paths; D-4 clarifies that only `level` needs a file importer in `core/level`; D-6 adds `within` to existing `readInside` guards and tests a sibling-folder link inside the repository. The rebutter conceded D-2 and recommended ratifying option (a) with a required `GateFacts.level` field, gathering level input in `tools/gate.gatherFacts`, and always running `proposeLevel` and `compareLevel`.

Checks: Read-only `grep` for `GateFacts` and `evaluateGate` under `src/`, plus reads of `src/core/gate.ts:60–102` and `src/tools/gate.ts:98–146`. The rebutter reports one `evaluateGate` caller, one `GateFacts` producer, and no tests that name either. No tests were run. No evidence path was named.

Open items: Human ratification of the corrected D-2 option remains open.

Claims a reviewer should verify: The rebutter's reported source locations and search findings.
