Candidate: c79952cf7df6b5f705c6fe20f5d0a6c8c8c1ecc4+7f25708996160df16b5ccc41b35678b547d21ffee4d12505b9016421a05a3107
Items: 19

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

## Hints (lexmap; not facts)

- **I-19** — lexical hints (lexmap; not facts): the section below; say which rows you opened and what you found

# Lexical neighbors of the candidate (hints, not facts)

Agent Manager tokenized the identifiers on the changed lines of the candidate (`git diff` plus untracked files) and lists UNCHANGED files that share rare identifiers with them. A shared identifier is a lexical match, not a resolved reference: use the list to decide what else to open; a row is not a finding by itself.

Index: 269 files, 8003 identifiers kept, 499 dropped as common (present in more than 20 files).
Candidate: 3 changed files, 134 rare identifiers on changed lines (184 common ones ignored).

Rows are pointers (score  path  — shared identifiers, heaviest first: rarity × shape); open what you judge relevant.

Code to open:
    25.8  src/tools/orient.ts  — textNamesId, INPUT_DIR, toLowerCase, RegExp, headerValue, members +10
    25.6  src/tools/run-role.ts  — resolveAssignment, INPUT_DIR, headerValue, unassigned, compared, unfinished +16
    23.7  src/core/record.ts  — textNamesId, toLowerCase, RegExp, headerValue, separated, damaged +4
    19.7  src/core/level.ts  — textNamesId, toLowerCase, RegExp, headerValue, esc, separated +6
    18.0  src/core/assignments.ts  — resolveAssignment, toLowerCase, unassigned, cell, trimmed, assigned +3
    17.3  src/core/impact.ts  — textNamesId, INPUT_DIR, RegExp, headerValue, checked, decides +2
    11.5  src/tools/candidate.ts  — currentCandidate, others, warning, finished, half
    11.4  src/view/static/index.html  [cross-language]  — toLowerCase, compare, esc, older, owns, placed +6
    10.9  src/core/layout.ts  — INPUT_DIR, RegExp, ids, wrote
    10.9  src/core/run-record.ts  — RecordText, compared, among, continued, finish, placed +5
    10.9  src/core/task.ts  — toLowerCase, headerValue, conv, among, spaces, warning +2
     9.1  src/core/lexmap/lexmap.ts  — toLowerCase, halves, judged, shown, make, entry +4
     8.3  src/tools/lock.ts  — headerValue, newer, person, beside, checked, final +4
     7.9  src/tools/test-fixtures.ts  — INPUT_DIR, cell, models, assignment, spaces, beside +2
     7.0  src/view/server.ts  — headerValue, older, placed, required, different, ids +1
     6.5  src/tools/impact.ts  — RegExp, headerValue, others
     6.4  src/tools/init.ts  — INPUT_DIR, RegExp
     6.3  src/core/candidate.ts  — headerValue, compare, compared, older, finished, have
     6.2  src/tools/level.ts  — INPUT_DIR, headerValue
     5.5  src/adapters/lexmap/git-working-tree.ts  — RegExp, separated, others, hold, have
Tests that exercise these identifiers:
    54.9  src/tools/run-role.test.ts  — nConversation, nModel, nProvider, nEnded, nOutcome, nStarted +17
    41.2  src/tools/current-candidate.test.ts  — nApproved, toContainEqual, nEnded, nOutcome, nStarted, nCandidate +14
    40.9  src/tools/start-commit.test.ts  — setStatus, nApproved, toContainEqual, nCandidate, nReviewer, toHaveLength +11
    27.2  src/tools/stop.test.ts  — nModel, nProvider, nEnded, nOutcome, nStarted, RegExp +2
    23.1  src/tools/level.test.ts  — nAnother, stringContaining, nThe, toHaveLength, toMatchObject, toMatch +2
    22.6  src/tools/run-role-restart.test.ts  — nConversation, nOutcome, nCandidate, toHaveLength, toMatch, models +5
    20.9  src/core/level.test.ts  — stringContaining, nThe, toMatchObject, toMatch, cases, damaged +6
    19.5  src/tools/impact-pack.test.ts  — stringContaining, nReviewer, toHaveLength, RegExp, toMatchObject, toMatch
Documentation that mentions them (potential doc updates):
    18.3  process/prompts/system.md  [cross-language]  — strength, swap, unclear, counterexamples, pending, unfinished +22
    18.3  template/process/prompts/system.md  [cross-language]  — strength, swap, unclear, counterexamples, pending, unfinished +22
    15.3  process/PROCESS.md  [cross-language]  — newer, owns, clears, planted, continued, finish +17
    15.3  template/process/PROCESS.md  [cross-language]  — newer, owns, clears, planted, continued, finish +17
    13.5  process/input/hlr/HLR-000-asdlc.md  [cross-language]  — halves, owns, clears, person, planted, separated +15
     5.2  docs/VISION.md  [cross-language]  — numbered, placed, decides, final, entry, different +3
     5.2  template/process/output/tasks/README.md  [cross-language]  — T11, numbered
     4.7  README.md  [cross-language]  — evaluated, planted, spaces, always, decides, shown +1
Sessions that talked about these names (transcripts, reports, verdicts):
    89.3  process/output/design/DDD-006-independence-b-a.md  [cross-language]  — builderRun, builderRuns, modelOf, readIn, recordNumber, reviewerRun +53
    66.3  process/output/tasks/T-026/build-progress.md  [cross-language]  — builderRun, modelOf, modelText, passingTask, readIn, reviewerRun +33
    44.7  process/output/ledger/src.md  [cross-language]  — textNamesId, headerValue, passing, placing, deciding, members +52
    32.0  process/output/tasks/T-004/build-progress.md  [cross-language]  — roleOf, headerValue, passing, placer, placing, deciding +29
    25.6  process/output/llr/LLR-045.md  [cross-language]  — passingTask, passing, placing, deciding, evaluated, counterexamples +24
    23.8  process/output/llr/LLR-048.md  [cross-language]  — passing, placing, deciding, evaluated, compared, blocking +29
    23.7  process/output/design/DDD-003-level.md  [cross-language]  — readIn, textNamesId, passing, deciding, members, evaluated +16
    21.7  process/output/llr/LLR-049.md  [cross-language]  — textNamesId, approving, evaluated, pending, blocking, halves +22
