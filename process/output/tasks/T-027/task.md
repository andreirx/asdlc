# T-027 — trace at levels B and A

HLR: HLR-000
Depends on: T-005
Files: src/
Must not change: process/input/
Tests: src/core/record.test.ts src/core/trace.test.ts src/tools/gate.test.ts src/tools/trace.test.ts

Cut from T-006. HLR-000 §10 and §12: at B the trace goes from HLR to LLR to code to test; at A in both directions; anything unlinked is listed as derived. The gate reports a test with no requirement that is not flagged as derived (planted defect). Exit: `asdlc trace` at B on a task of this repository shows the four-step links and the derived items.

## 2026-12-01 — the manager: the design after challenge and rebuttal

C-T-027-1 agrees with five decisions and challenges D-2, D-3 and D-5. B-T-027-1 concedes D-2 and D-3 with the
corrected options (unreadable LLR records and listing failures are kept in the facts before the filter by task;
`textNamesId` is applied directly to the id set). It rebuts D-5 with evidence: the requirement names LLR-011's link
for the step from LLR to test, and the challenger's option would give `trace:<LLR>` findings on accepted T-024 and
T-025 for tests that do name their LLR (`describe('LLR-040: …'`), because `textNamesId` rejects an id followed by `:`.
The manager takes the rebuttal: at B and A the step from LLR to test is LLR-011's link, computed once and used for
the row and for the findings; the other steps use `textNamesId`; D-5 gets the rebutter's sentence that says so and
names the known difference. `textNamesId` is not changed in this task. Design approval is not asked now (DEC-012).

## 2026-12-01 — the manager: disposition of F-040 (corrects the entry above)

The entry above kept `textNamesId` unchanged. The build shows the cost: accepted T-035 gets a false
`trace:nocode:LLR-046` (the code says `// LLR-046: both halves …`), and 319 test cases under a
`describe('LLR-nnn: …')` title are listed as tests with no requirement. The rebutter's option (a) is taken now: an id
followed by `:` and then white space or the end of the text names the id; an id followed by `:` and another character
(`T-9:trace…`, a finding id) still does not. One rule, in `textNamesId`, with the LLR that states it corrected by a
dated entry and the callers of `textNamesId` checked for a changed result on this repository's records (the gate of
every task before and after, stored). After it, the step from LLR to test at B and A can use `textNamesId` too, as the
challenger asked, if the stored comparison shows no new finding; otherwise it stays LLR-011's link. This round comes
before the review.

## 2026-12-01 — the manager: disposition of R-T-027-1

Four required changes, each reproduced by the reviewer, each inside LLR-051 to LLR-053; all taken whole: (1) a
header that reads `unknown` (`Task`, `Tests`) is an unread key at B and A, not an id or a file name; (2) the outcome
of a file read reaches the row, the finding and the count — an unreadable test is not "does not exist", an unreadable
changed source is `unknown` and is not counted as derived; (3) one rule for a declared id through the whole B/A chain,
`Parent` included; (4) one reverse finding per test file, whatever the spelling of its path. Level-C results stay
unchanged. First cycle. Nothing beyond these four.

## 2026-12-01 — the manager: disposition of R-T-027-2

Three corrections remain, each a continuation of a change already taken; all three taken: (1) an absolute or
repository-escaping path in `Tests` is reported as written and is never read as its relative namesake; (2) `Tests` is
interpreted before any file is opened, and each B/A trace path is read once; (3) the row of a possible LLR member
keeps the state of its test link — `none` only when the files were read. Second cycle. Scope frozen: the next review
confirms these three and gives its result; a further point becomes a finding with its own task.

## 2026-12-01 — the manager: disposition of R-T-027-3

Two of the three frozen corrections pass. One part of correction 1 remains: a path whose folding leaves the
repository (`./../x`, `sub/../../x`) is still looked up. It is the same correction, not a new point, and it is one
line: the folding result decides, not the start of the spelling. One last builder round for this line only, then the
review gives its result on it. Anything else the review sees goes to a finding.
