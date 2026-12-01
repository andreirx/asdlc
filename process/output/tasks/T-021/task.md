# T-021 — The gate finds a claim's output in the whole list item, and reads `outputs/<T>/name.txt`

HLR: HLR-000
Depends on: T-020
Files: src/
Must not change: process/input/
Tests: src/tools/gate.test.ts

Finding F-026. The gate looks for the stored output of an EXECUTED claim only on the line that carries the word, and
does not read the form `outputs/<T>/name.txt`. T-014's report names its outputs lower in the same list item, or in
that form; the files exist and three findings are counted. Wanted: what F-026 proposes. Exit: a test with each of
T-014's three lines (35, 51, 60); the gate for T-014 no longer lists them.

2026-12-01, the manager: T-005's report line 59 is the same case (the output is named on the next line of the same paragraph); the gate for T-005 no longer lists it either.
