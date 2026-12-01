Candidate: 1ecda2239fffade0330dadf3a9f23e267bb8dd76+e90f3f40f162744fa57fac91b82e468f39db2c886be5f7f1b284f73cfd7e050f
Items: 42

# Impact set — T-027

Written by `asdlc impact`; rewritten at each run. The change: the start commit 1ecda2239fffade0330dadf3a9f23e267bb8dd76 → the working tree, without process/output/, process/verification/, process/.local/. Name every item (I-1, I-2, …) in the review and say what you checked for it.

## Facts

Facts: read from git and from the import statements of the source and test files (56 source files, 36 test files read). Scope: the lists cover relative imports resolved to source files; non-relative names (packages, built-ins, path aliases) are not followed.

Changed files: 12
- src/cli/asdlc.ts — source file, module src/cli
- src/core/gate.ts — source file, module src/core
- src/core/record.test.ts — test file
- src/core/record.ts — source file, module src/core
- src/core/trace.test.ts — test file
- src/core/trace.ts — source file, module src/core
- src/tools/depgraph.ts — source file, module src/tools
- src/tools/gate.test.ts — test file
- src/tools/gate.ts — source file, module src/tools
- src/tools/impact.ts — source file, module src/tools
- src/tools/trace.test.ts — test file
- src/tools/trace.ts — source file, module src/tools

Limits of the graph (imports or files that can hide an edge or a linked test): none

No failure-modes file for src/cli (process/input/failure-modes/src.md not found).
No failure-modes file for src/core (process/input/failure-modes/src.md not found).
No failure-modes file for src/tools (process/input/failure-modes/src.md not found).

### Items

- **I-1** — touched module src/cli: changed: src/cli/asdlc.ts; direct dependents: none; reach: none
- **I-2** — touched module src/core: changed: src/core/gate.ts, src/core/record.ts, src/core/trace.ts; direct dependents: src/adapters/activity, src/adapters/lexmap, src/adapters/providers/antigravity, src/adapters/providers/claude-code, src/adapters/providers/codex, src/adapters/providers/copilot, src/application/ports, src/cli, src/core/lexmap, src/tools, src/view; reach: src/adapters/activity, src/adapters/clock, src/adapters/filesystem, src/adapters/lexmap, src/adapters/providers/antigravity, src/adapters/providers/claude-code, src/adapters/providers/codex, src/adapters/providers/copilot, src/application/ports, src/cli, src/core/lexmap, src/tools, src/view
- **I-3** — touched module src/tools: changed: src/tools/depgraph.ts, src/tools/gate.ts, src/tools/impact.ts, src/tools/trace.ts; direct dependents: src/cli; reach: src/cli
- **I-4** — dependent module src/adapters/activity: depends directly on src/core
- **I-5** — dependent module src/adapters/clock: through other modules on src/core
- **I-6** — dependent module src/adapters/filesystem: through other modules on src/core
- **I-7** — dependent module src/adapters/lexmap: depends directly on src/core
- **I-8** — dependent module src/adapters/providers/antigravity: depends directly on src/core
- **I-9** — dependent module src/adapters/providers/claude-code: depends directly on src/core
- **I-10** — dependent module src/adapters/providers/codex: depends directly on src/core
- **I-11** — dependent module src/adapters/providers/copilot: depends directly on src/core
- **I-12** — dependent module src/application/ports: depends directly on src/core
- **I-13** — dependent module src/core/lexmap: depends directly on src/core
- **I-14** — dependent module src/view: depends directly on src/core
- **I-15** — test src/adapters/providers/stop.test.ts: imports src/tools/lock.ts, which reaches src/core/record.ts; requirements: LLR-023, LLR-024
- **I-16** — test src/core/assignments.test.ts: imports src/core/task.ts, which reaches src/core/record.ts; requirements: LLR-001, LLR-022
- **I-17** — test src/core/impact.test.ts: imports src/core/impact.ts, which reaches src/core/record.ts; requirements: LLR-3, LLR-007, LLR-008, LLR-12, LLR-031, LLR-041, LLR-042, LLR-043
- **I-18** — test src/core/level.test.ts: imports src/core/record.ts; requirements: LLR-031, LLR-035, LLR-036, LLR-037, LLR-038, LLR-039
- **I-19** — test src/core/packs.test.ts: imports src/core/packs.ts, which reaches src/core/record.ts; requirements: none
- **I-20** — test src/core/record.test.ts: changed; requirements: LLR-1, LLR-040, LLR-046, LLR-051, LLR-901
- **I-21** — test src/core/task.test.ts: imports src/core/task.ts, which reaches src/core/record.ts; requirements: LLR-015
- **I-22** — test src/core/trace.test.ts: changed; requirements: LLR-011, LLR-051, LLR-052, LLR-053, LLR-999
- **I-23** — test src/tools/current-candidate.test.ts: imports src/tools/gate.ts; requirements: LLR-018
- **I-24** — test src/tools/depgraph.test.ts: imports src/tools/depgraph.ts; requirements: LLR-008, LLR-031, LLR-032, LLR-034, LLR-035
- **I-25** — test src/tools/gate.test.ts: changed; requirements: LLR-009, LLR-010, LLR-011, LLR-012, LLR-013, LLR-014, LLR-017, LLR-018, LLR-020, LLR-025, LLR-028, LLR-029, LLR-040, LLR-043, LLR-045, LLR-048, LLR-049, LLR-050, LLR-051, LLR-052, LLR-053, LLR-777, LLR-901, LLR-902, LLR-903
- **I-26** — test src/tools/impact-pack.test.ts: imports src/tools/lock.ts, which reaches src/core/record.ts; requirements: LLR-044
- **I-27** — test src/tools/impact.test.ts: imports src/tools/impact.ts; requirements: LLR-001, LLR-031, LLR-041, LLR-043, LLR-901, LLR-902
- **I-28** — test src/tools/level.test.ts: imports src/tools/impact.ts; requirements: LLR-036, LLR-037, LLR-039
- **I-29** — test src/tools/lock.test.ts: imports src/tools/lock.ts, which reaches src/core/record.ts; requirements: LLR-007
- **I-30** — test src/tools/orientation.test.ts: imports src/tools/orient.ts, which reaches src/core/record.ts; requirements: LLR-001, LLR-002, LLR-003, LLR-021, LLR-035, LLR-046, LLR-047
- **I-31** — test src/tools/run-role-provider-error.test.ts: imports src/tools/run-role.ts, which reaches src/core/record.ts; requirements: LLR-019
- **I-32** — test src/tools/run-role-restart.test.ts: imports src/tools/candidate.ts, which reaches src/core/record.ts; requirements: LLR-008, LLR-017
- **I-33** — test src/tools/run-role-time-limit.test.ts: imports src/tools/lock.ts, which reaches src/core/record.ts; requirements: LLR-022, LLR-023, LLR-024
- **I-34** — test src/tools/run-role.test.ts: imports src/tools/lock.ts, which reaches src/core/record.ts; requirements: LLR-001, LLR-002, LLR-003, LLR-004, LLR-006, LLR-007, LLR-008, LLR-017, LLR-018, LLR-047
- **I-35** — test src/tools/start-commit.test.ts: imports src/tools/gate.ts; requirements: LLR-015, LLR-016, LLR-017, LLR-046, LLR-047
- **I-36** — test src/tools/stop.test.ts: imports src/tools/lock.ts, which reaches src/core/record.ts; requirements: LLR-024
- **I-37** — test src/tools/trace.test.ts: changed; requirements: LLR-1, LLR-052
- **I-38** — test src/view/server.test.ts: imports src/view/server.ts, which reaches src/core/record.ts; requirements: none
- **I-39** — finding F-023 (process/output/findings/F-023.md): A Codex, Antigravity or Copilot run whose provider has a child does not end when it is stopped — names src/cli/asdlc.ts
- **I-40** — finding F-039 (process/output/findings/F-039.md): At C, and in the `acceptance` check, a key that reads `unknown` is still taken as a value — names src/tools/gate.test.ts
- **I-41** — finding F-040 (process/output/findings/F-040.md): The B trace links code by `textNamesId`, which does not see `LLR-nnn:`; accepted T-035 gets a false `trace:nocode` — names T-027; names src/core/record.ts, src/core/trace.ts

## Hints (lexmap; not facts)

- **I-42** — lexical hints (lexmap; not facts): the section below; say which rows you opened and what you found

# Lexical neighbors of the candidate (hints, not facts)

Agent Manager tokenized the identifiers on the changed lines of the candidate (`git diff` plus untracked files) and lists UNCHANGED files that share rare identifiers with them. A shared identifier is a lexical match, not a resolved reference: use the list to decide what else to open; a row is not a finding by itself.

Index: 274 files, 8087 identifiers kept, 505 dropped as common (present in more than 20 files).
Candidate: 12 changed files, 343 rare identifiers on changed lines (286 common ones ignored).

Rows are pointers (score  path  — shared identifiers, heaviest first: rarity × shape); open what you judge relevant.

Code to open:
   100.5  src/core/impact.ts  — titleOf, ChangedFile, changedKind, byFile, changedTests, existsUnknown +30
    82.7  src/tools/orient.ts  — taskText, resolveStartCommit, startCommitNotACommit, statusText, OUTPUT_DIR, BLANK_START_COMMIT +40
    66.1  src/core/level.ts  — linesOutsideFences, toUpperCase, isDirectory, flatMap, ReadonlySet, syntaxErrors +33
    65.3  src/core/lexmap/lexmap.ts  — byFile, changedFiles, SourceFile, ReadonlySet, ReadonlyMap, TypeScript +34
    56.0  src/tools/level.ts  — isAbsent, firstLine, readInside, realRoot, isDirectory, headerList +14
    43.3  src/tools/run-role.ts  — statusText, OUTPUT_DIR, BLANK_START_COMMIT, headerList, INPUT_DIR, endsWith +23
    35.5  src/core/depgraph.ts  — ImportFact, flatMap, ReadonlySet, syntaxErrors, ReadonlyMap, TypeScript +17
    34.6  src/tools/candidate.ts  — resolveStartCommit, startCommitNotACommit, statusText, BLANK_START_COMMIT, computation, quiet +8
    32.4  src/view/static/index.html  [cross-language]  — localeCompare, TypeScript, toLowerCase, direction, cut, white +26
    29.3  src/view/server.ts  — withFileTypes, localeCompare, isDirectory, endsWith, headerValue, readHeader +13
    26.8  src/adapters/lexmap/git-working-tree.ts  — withFileTypes, SourceFile, RegExp, excluded, renames, byte +13
    22.8  src/core/task.ts  — toUpperCase, BLANK_START_COMMIT, toLowerCase, headerValue, readHeader, colon +4
    19.7  src/core/layout.ts  — OUTPUT_DIR, INPUT_DIR, RegExp, digit, digits, letter +1
    17.4  src/core/candidate.ts  — OUTPUT_DIR, endsWith, headerValue, readHeader, byte, listing +6
    16.5  src/adapters/providers/codex/adapter.ts  — isArray, inner, Array, configuration, Pick, ENOENT +14
    16.4  src/adapters/providers/claude-code/adapter.ts  — isArray, parsed, Array, configuration, directly, ENOENT +15
    16.2  src/tools/init.ts  — withFileTypes, INPUT_DIR, RegExp, endsWith, opts, readdir +2
    14.7  src/core/lexmap/tokenize.ts  — ReadonlySet, TypeScript, toLowerCase, digit, digits, letter +4
    14.1  src/core/run-record.ts  — RecordText, endsWith, cut, saying, reverse, prefix +5
    13.0  src/core/activity.ts  — isArray, endsWith, computation, Array, pop, complete +5
Tests that exercise these identifiers:
    48.0  src/tools/depgraph.test.ts  — o000, o644, toContainEqual, TypeScript, toHaveLength, nLog +30
    47.1  src/tools/run-role.test.ts  — nTask, nThe, toBeGreaterThan, RegExp, toHaveLength, toMatchObject +26
    46.8  src/tools/start-commit.test.ts  — setStatus, nStart, toContainEqual, toHaveLength, toMatchObject, nLog +19
    44.3  src/core/impact.test.ts  — ChangedFile, changedKind, existsUnknown, ImportFact, syntaxErrors, toBeGreaterThan +20
    40.6  src/core/level.test.ts  — linesOutsideFences, ImportFact, nThe, syntaxErrors, toMatchObject, indexOf +27
    39.4  src/tools/impact.test.ts  — o000, o644, nStart, toMatchObject, nLog, indexOf +21
    38.4  src/tools/level.test.ts  — o000, o644, readInside, nThe, toHaveLength, toMatchObject +17
    38.1  src/tools/orientation.test.ts  — nTask, nStart, nThe, toMatchObject, nLog, nOwner +20
Documentation that mentions them (potential doc updates):
    29.9  process/prompts/system.md  [cross-language]  — describes, parents, compiler, enclosing, assertions, counterexamples +39
    29.9  template/process/prompts/system.md  [cross-language]  — describes, parents, compiler, enclosing, assertions, counterexamples +39
    24.5  process/PROCESS.md  [cross-language]  — kinds, walking, arguments, clears, deletion, depth +33
    24.5  template/process/PROCESS.md  [cross-language]  — kinds, walking, arguments, clears, deletion, depth +33
    24.3  process/input/hlr/HLR-000-asdlc.md  [cross-language]  — TypeScript, wording, flagged, walking, clears, halves +28
    11.0  README.md  [cross-language]  — evaluated, arguments, directions, folders, planted, unlinked +10
    10.0  docs/VISION.md  [cross-language]  — saying, ones, come, folders, nobody, proof +10
     9.4  process/prompts/roles/manager.md  [cross-language]  — addition, quiet, loaded, belongs, Pick, defect +9
Sessions that talked about these names (transcripts, reports, verdicts):
   241.6  process/output/design/DDD-007-trace-b-a.md  [cross-language]  — parseSources, passingTask, renderTrace, testLinksOf, testsListed, CodeItem +115
   164.4  process/output/tasks/T-027/build-progress.md  [cross-language]  — depthTraceOf, parseSources, passingTask, readRecords, renderTrace, testLinksOf +83
   154.5  process/output/ledger/src.md  [cross-language]  — depthTraceOf, importFactsOf, passingTask, readRecords, renderTrace, testLinksOf +112
    61.3  process/output/design/DDD-003-level.md  [cross-language]  — readIn, GateFacts, linesOutsideFences, readInside, textNamesId, readHeader +55
    54.5  process/output/design/DDD-006-independence-b-a.md  [cross-language]  — readIn, readRecords, evaluateGate, GateFacts, textNamesId, INPUT_DIR +40
    53.6  process/output/design/DDD-002-impact.md  [cross-language]  — parseSources, GateFacts, RecordText, resolveStartCommit, textNamesId, passing +46
    50.9  process/output/tasks/T-026/build-progress.md  [cross-language]  — passingTask, readIn, readRecords, evaluateGate, GateFacts, INPUT_DIR +32
    47.8  process/output/design/DDD-001-depgraph.md  [cross-language]  — importFactsOf, forEachChild, isStringLiteral, ImportFact, syntaxErrors, TypeScript +34
