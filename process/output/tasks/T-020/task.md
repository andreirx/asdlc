# T-020 — The gate reads an output named as `…/name.txt`

HLR: HLR-000
Depends on: T-008
Files: src/
Must not change: process/input/
Tests: src/tools/gate.test.ts

Finding F-024. The gate's evidence reader takes a full path under `process/verification/outputs/` or a backticked
bare `name.txt`. A report that names a stored output as `…/name.txt` (or `.../name.txt`) is reported as having no
stored output, although the file exists. Wanted: that form is read as `name.txt` under `outputs/<T>/`. Exit: a test
with a line of T-009's report; the gate for T-009 no longer lists the thirteen lines whose files exist.
