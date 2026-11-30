# T-017 — lexmap in use: the command and the hints in the builder's pack

HLR: HLR-000
Depends on: T-006
Files: src/, template/, process/prompts/
Must not change: process/input/

HLR-000 §7, §12, §16: `lexmap` is carried over and ships in version one; its output is labeled as hints; the builder's pack holds lexmap hints. Today the code is under `src/core/lexmap/` and `src/cli/lexmap.ts`, `asdlc` has no `lexmap` command, and no pack gets hints (finding F-013 item 3).
