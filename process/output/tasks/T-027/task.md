# T-027 — trace at levels B and A

HLR: HLR-000
Depends on: T-005
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §10 and §12: at B the trace goes from HLR to LLR to code to test; at A in both directions; anything unlinked is listed as derived. The gate reports a test with no requirement that is not flagged as derived (planted defect). Exit: `asdlc trace` at B on a task of this repository shows the four-step links and the derived items.
