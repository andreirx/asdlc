Candidate: c79952cf7df6b5f705c6fe20f5d0a6c8c8c1ecc4+d95c6cc4e0437eee94e6b47c0ca077b41c87f23b6d748644689558718a3a6bc8
Items: 20

# Impact set — T-026

Written by `asdlc impact`; rewritten at each run. The change: the start commit c79952cf7df6b5f705c6fe20f5d0a6c8c8c1ecc4 → the working tree, without process/output/, process/verification/, process/.local/. Name every item (I-1, I-2, …) in the review and say what you checked for it.

## Facts

Facts: read from git and from the import statements of the source and test files (54 source files, 34 test files read). Scope: the lists cover relative imports resolved to source files; non-relative names (packages, built-ins, path aliases) are not followed.

Changed files: 3
- src/core/gate.ts — source file, module src/core
- src/tools/gate.test.ts — test file
- src/tools/gate.ts — source file, module src/tools

Limits of the graph (imports or files that can hide an edge or a linked test): none

No failure-modes file for src/core (process/input/failure-modes/src.md not found).
No failure-modes file for src/tools (process/input/failure-modes/src.md not found).

### Items

- **I-1** — touched module src/core: changed: src/core/gate.ts; direct dependents: src/adapters/activity, src/adapters/lexmap, src/adapters/providers/antigravity, src/adapters/providers/claude-code, src/adapters/providers/codex, src/adapters/providers/copilot, src/application/ports, src/cli, src/core/lexmap, src/tools, src/view; reach: src/adapters/activity, src/adapters/clock, src/adapters/filesystem, src/adapters/lexmap, src/adapters/providers/antigravity, src/adapters/providers/claude-code, src/adapters/providers/codex, src/adapters/providers/copilot, src/application/ports, src/cli, src/core/lexmap, src/tools, src/view
- **I-2** — touched module src/tools: changed: src/tools/gate.ts; direct dependents: src/cli; reach: src/cli
- **I-3** — dependent module src/adapters/activity: depends directly on src/core
- **I-4** — dependent module src/adapters/clock: through other modules on src/core
- **I-5** — dependent module src/adapters/filesystem: through other modules on src/core
- **I-6** — dependent module src/adapters/lexmap: depends directly on src/core
- **I-7** — dependent module src/adapters/providers/antigravity: depends directly on src/core
- **I-8** — dependent module src/adapters/providers/claude-code: depends directly on src/core
- **I-9** — dependent module src/adapters/providers/codex: depends directly on src/core
- **I-10** — dependent module src/adapters/providers/copilot: depends directly on src/core
- **I-11** — dependent module src/application/ports: depends directly on src/core
- **I-12** — dependent module src/cli: depends directly on src/core, src/tools
- **I-13** — dependent module src/core/lexmap: depends directly on src/core
- **I-14** — dependent module src/view: depends directly on src/core
- **I-15** — test src/tools/current-candidate.test.ts: imports src/tools/gate.ts; requirements: LLR-018
- **I-16** — test src/tools/gate.test.ts: changed; requirements: LLR-009, LLR-010, LLR-011, LLR-012, LLR-013, LLR-014, LLR-017, LLR-018, LLR-020, LLR-025, LLR-028, LLR-029, LLR-040, LLR-043, LLR-045, LLR-048, LLR-049, LLR-050, LLR-777, LLR-901, LLR-902, LLR-903
- **I-17** — test src/tools/start-commit.test.ts: imports src/tools/gate.ts; requirements: LLR-015, LLR-016, LLR-017, LLR-046, LLR-047
- **I-18** — finding F-038 (process/output/findings/F-038.md): T-026: how a human owner is recorded at A; the `Reviewer` key; no separate `independence` command — names T-026
- **I-19** — finding F-039 (process/output/findings/F-039.md): At C, and in the `acceptance` check, a key that reads `unknown` is still taken as a value — names T-026; names src/tools/gate.test.ts

## Hints (lexmap; not facts)

- **I-20** — lexical hints (lexmap; not facts): the section below; say which rows you opened and what you found

# Lexical neighbors of the candidate (hints, not facts)

Agent Manager tokenized the identifiers on the changed lines of the candidate (`git diff` plus untracked files) and lists UNCHANGED files that share rare identifiers with them. A shared identifier is a lexical match, not a resolved reference: use the list to decide what else to open; a row is not a finding by itself.

Index: 269 files, 8008 identifiers kept, 499 dropped as common (present in more than 20 files).
Candidate: 3 changed files, 163 rare identifiers on changed lines (209 common ones ignored).

Rows are pointers (score  path  — shared identifiers, heaviest first: rarity × shape); open what you judge relevant.

Code to open:
    44.4  src/tools/run-role.ts  — resolveAssignment, unreadableStartCommit, BLANK_START_COMMIT, treeLine, INPUT_DIR, endsWith +22
    39.8  src/tools/candidate.ts  — currentCandidate, unreadableStartCommit, candidateSource, BLANK_START_COMMIT, treeLine, dropped +5
    33.4  src/tools/orient.ts  — textNamesId, BLANK_START_COMMIT, INPUT_DIR, toLowerCase, RegExp, endsWith +15
    24.2  src/core/record.ts  — textNamesId, toLowerCase, RegExp, headerValue, separated, damaged +5
    23.3  src/tools/impact.ts  — candidateUnknownReason, BLANK_START_COMMIT, treeLine, RegExp, headerValue, others +3
    22.8  src/core/level.ts  — textNamesId, toLowerCase, RegExp, headerValue, esc, separated +10
    22.0  src/core/impact.ts  — candidateUnknownReason, textNamesId, INPUT_DIR, RegExp, headerValue, dropped +4
    19.3  src/core/assignments.ts  — resolveAssignment, toLowerCase, unassigned, cell, trimmed, unread +5
    18.2  src/core/task.ts  — BLANK_START_COMMIT, toLowerCase, headerValue, conv, among, spaces +3
    17.6  src/core/candidate.ts  — candidateSource, endsWith, headerValue, compare, compared, older +3
    14.2  src/core/run-record.ts  — RecordText, endsWith, compared, among, continued, finish +7
    13.2  src/core/lexmap/lexmap.ts  — toLowerCase, endsWith, halves, dropped, judged, shown +7
    12.8  src/view/static/index.html  [cross-language]  — toLowerCase, esc, compare, older, owns, selected +8
    12.1  src/view/server.ts  — endsWith, headerValue, older, placed, finally, required +5
    11.4  src/core/layout.ts  — INPUT_DIR, RegExp, ids, wrote, otherwise
    10.4  src/tools/init.ts  — INPUT_DIR, RegExp, endsWith, rel
    10.1  src/tools/level.ts  — INPUT_DIR, endsWith, headerValue, rel, otherwise
     9.0  src/adapters/providers/antigravity/adapter.ts  — conversation_id, trimmed, warning, approve, self, different +2
     8.8  src/tools/lock.ts  — headerValue, newer, person, beside, checked, final +5
     8.0  src/tools/test-fixtures.ts  — INPUT_DIR, cell, models, assignment, spaces, beside +2
Tests that exercise these identifiers:
    56.1  src/tools/run-role.test.ts  — nConversation, nModel, nProvider, nEnded, nOutcome, nStarted +19
    49.2  src/tools/current-candidate.test.ts  — nApproved, toContainEqual, candidateSource, nEnded, nOutcome, nStarted +17
    45.0  src/tools/start-commit.test.ts  — setStatus, nApproved, toContainEqual, nCandidate, nReviewer, treeLine +13
    33.2  src/tools/level.test.ts  — nAnother, o000, o644, stringContaining, nThe, toHaveLength +7
    27.8  src/tools/stop.test.ts  — nModel, nProvider, nEnded, nOutcome, nStarted, RegExp +3
    24.1  src/tools/impact.test.ts  — o000, o644, stringContaining, nReviewer, toMatchObject, toMatch +3
    23.5  src/core/level.test.ts  — stringContaining, nThe, toMatchObject, toMatch, unread, cases +9
    23.2  src/tools/run-role-restart.test.ts  — nConversation, nOutcome, nCandidate, toHaveLength, toMatch, models +6
Documentation that mentions them (potential doc updates):
    20.6  process/prompts/system.md  [cross-language]  — strength, swap, unclear, counterexamples, pending, unfinished +26
    20.6  template/process/prompts/system.md  [cross-language]  — strength, swap, unclear, counterexamples, pending, unfinished +26
    18.2  process/PROCESS.md  [cross-language]  — newer, owns, clears, planted, continued, finish +22
    18.2  template/process/PROCESS.md  [cross-language]  — newer, owns, clears, planted, continued, finish +22
    16.4  process/input/hlr/HLR-000-asdlc.md  [cross-language]  — halves, owns, clears, person, planted, separated +20
     5.8  process/prompts/roles/manager.md  [cross-language]  — person, defect, make, verdict, approve, naming +4
     5.8  template/process/prompts/roles/manager.md  [cross-language]  — person, defect, make, verdict, approve, naming +4
     5.7  docs/VISION.md  [cross-language]  — numbered, placed, decides, final, entry, different +4
Sessions that talked about these names (transcripts, reports, verdicts):
   115.2  process/output/design/DDD-006-independence-b-a.md  [cross-language]  — builderRun, builderRuns, listRunEvidence, modelOf, readIn, readRecords +64
   100.4  process/output/tasks/T-026/build-progress.md  [cross-language]  — builderRun, listRunEvidence, modelOf, modelText, passingTask, readIn +47
    71.7  process/output/ledger/src.md  [cross-language]  — readRecords, roleAt, rulesOf, unreadableRuns, textNamesId, BLANK_START_COMMIT +60
    33.5  process/output/tasks/T-004/build-progress.md  [cross-language]  — roleOf, headerValue, passing, placer, placing, deciding +32
    26.7  process/output/llr/LLR-045.md  [cross-language]  — passingTask, passing, placing, deciding, evaluated, counterexamples +26
    25.5  process/output/llr/LLR-048.md  [cross-language]  — passing, placing, deciding, evaluated, compared, blocking +32
    25.1  process/output/design/DDD-003-level.md  [cross-language]  — readIn, textNamesId, passing, deciding, evaluated, counterexamples +19
    24.1  process/output/tasks/T-024/build-progress.md  [cross-language]  — passingTask, toMatchObject, passing, evaluated, pending, planted +20
