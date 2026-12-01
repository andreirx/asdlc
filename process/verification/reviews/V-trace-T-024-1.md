Result: findings
Verifier: codex/gpt-6.2-astra
Candidate: 1a1b4e0037b0c505bde591d55e9c9fcc46ee1cd1+8645c9631c6f04737720a9c6237dd8e741c5280727073bacf21d94994927ee7a

# Trace verification — T-024

## TRACE-1 — level-B code links are missing

`status.md` records level B. HLR-000 §10, PROCESS.md §4 and the trace-verifier role require HLR → LLR → code → test links at B.

`process/verification/trace/T-024.md:1–13` explicitly supplies a level-C matrix. It links the task and LLR-036–040 directly to test files, but identifies no implementing code units. The required LLR → code → test chains are therefore missing from the supplied evidence.

This prevents verification that each requirement has an identified implementation and that each task change has a requirement or preservation duty.

**Smallest correction:** supplement the existing trace evidence with the implementing code locations and corresponding tests for LLR-036–040. Account for task-changed code through these requirements or named preservation duties. This finding does not require a new trace framework.

## Per-link assessment

Inspection of the delivered requirements and test assertions establishes:

| Link | Assessment |
|---|---|
| HLR-000 → LLR-036–040 | Present: each LLR names HLR-000 and explains its source obligation. |
| T-024 → listed tests | Present and substantive: scope policy, command behavior and the planted gate defect have assertions. |
| LLR-036 → tests | Present and correct: source/test/document paths, directories, new modules and absent `Files`. |
| LLR-037 → tests | Present and correct: severity sections, exact/lower-bound/unknown results, fences, line numbers and file selection. |
| LLR-038 → tests | Present and correct: dependency reach, severity precedence, irreversible-path overlap and incomplete facts. |
| LLR-039 → tests | Present and correct: lowering decisions, unknown comparisons, output, usage, deterministic output and unchanged Git status. |
| LLR-040 → tests | Present and correct: planted defect, severity, lowering decisions, waivers, unknown keys and placeholder removal. |
| LLR-036–040 → implementing code → tests | Missing from the supplied matrix; not verified. |

No listed LLR lacks a test link. The fence-reader test under DDD-003 D-5 supports LLR-037’s fence and line-number rules; it is not unexplained test behavior. Existing tests for other tasks in the shared gate file are outside this assessment.

## Evidence and limits

Trace output read: `process/verification/trace/T-024.md`, SHA-256 `8e84eeff0856b00a8bbb862e7baf74d90b97ec4afded0c613948ffa25e68b778`.

Orientation succeeded using `node --import tsx src/cli/asdlc.ts orient --role trace-verifier --task T-024` after the npm launcher failed to create its IPC socket. On-disk hashes of all three test files match the delivered pack.

The task context reports that the current tree differs from the builder candidate named above. Git comparison with builder commit `ced1df4` identifies changes in `src/tools/orient.ts`, `src/tools/orientation.test.ts` and `src/tools/start-commit.test.ts`. This record does not verify those later changes or certify the complete earlier candidate.

Tests were inspected, not executed. Trace was not regenerated because it writes a record and this run is read-only. No files were changed.
