Candidate: 68805dbfc963ee59f19376daf23716c1d414b172+53b6a8b931788dd2142cc45937a8e7cb276a94b4d86f89b6dc6b3db69505f36a
Items: 12

# Impact set — T-036

Written by `asdlc impact`; rewritten at each run. The change: the start commit 68805dbfc963ee59f19376daf23716c1d414b172 → the working tree, without process/output/, process/verification/, process/.local/. Name every item (I-1, I-2, …) in the review and say what you checked for it.

## Facts

Facts: read from git and from the import statements of the source and test files (54 source files, 34 test files read). Scope: the lists cover relative imports resolved to source files; non-relative names (packages, built-ins, path aliases) are not followed.

Changed files: 9
- process/VERSION — names no module
- process/prompts/packs.md — names no module
- process/prompts/roles/reviewer.md — names no module
- src/tools/orient.ts — source file, module src/tools
- src/tools/orientation.test.ts — test file
- src/tools/run-role.test.ts — test file
- src/tools/start-commit.test.ts — test file
- template/process/prompts/packs.md — names no module
- template/process/prompts/roles/reviewer.md — names no module

Limits of the graph (imports or files that can hide an edge or a linked test): none

No failure-modes file for src/tools (process/input/failure-modes/src.md not found).

### Items

- **I-1** — touched module src/tools: changed: src/tools/orient.ts; direct dependents: src/cli; reach: src/cli
- **I-2** — dependent module src/cli: depends directly on src/tools
- **I-3** — test src/tools/current-candidate.test.ts: imports src/tools/run-role.ts, which reaches src/tools/orient.ts; requirements: LLR-018
- **I-4** — test src/tools/depgraph.test.ts: imports src/tools/orient.ts; requirements: LLR-008, LLR-031, LLR-032, LLR-034, LLR-035
- **I-5** — test src/tools/impact-pack.test.ts: imports src/tools/orient.ts; requirements: LLR-044
- **I-6** — test src/tools/orientation.test.ts: changed; requirements: LLR-001, LLR-002, LLR-003, LLR-021, LLR-035, LLR-046, LLR-047
- **I-7** — test src/tools/run-role-provider-error.test.ts: imports src/tools/run-role.ts, which reaches src/tools/orient.ts; requirements: LLR-019
- **I-8** — test src/tools/run-role-time-limit.test.ts: imports src/tools/run-role.ts, which reaches src/tools/orient.ts; requirements: LLR-022, LLR-023, LLR-024
- **I-9** — test src/tools/run-role.test.ts: changed; requirements: LLR-001, LLR-002, LLR-003, LLR-004, LLR-006, LLR-007, LLR-008, LLR-017, LLR-018, LLR-047
- **I-10** — test src/tools/start-commit.test.ts: changed; requirements: LLR-015, LLR-016, LLR-017, LLR-046, LLR-047
- **I-11** — finding F-017 (process/output/findings/F-017.md): `orient` leaves out of a pack an LLR whose `Task` cannot be read — names src/tools/orient.ts

## Hints (lexmap; not facts)

- **I-12** — lexical hints (lexmap; not facts): the section below; say which rows you opened and what you found

# Lexical neighbors of the candidate (hints, not facts)

Agent Manager tokenized the identifiers on the changed lines of the candidate (`git diff` plus untracked files) and lists UNCHANGED files that share rare identifiers with them. A shared identifier is a lexical match, not a resolved reference: use the list to decide what else to open; a row is not a finding by itself.

Index: 267 files, 7987 identifiers kept, 498 dropped as common (present in more than 20 files).
Candidate: 9 changed files, 115 rare identifiers on changed lines (179 common ones ignored).

Rows are pointers (score  path  — shared identifiers, heaviest first: rarity × shape); open what you judge relevant.

Code to open:
    26.8  src/adapters/lexmap/git-working-tree.ts  — isAbsolute, quotePath, createHash, pathspecs, pathspec, color +20
    22.3  src/core/lexmap/lexmap.ts  — quotePath, settleOrder, quote, spelling, excluded, specs +20
    21.5  src/core/layout.ts  — REVIEWER_EXCLUDED_DIRS, TASKS_DIR, pathspec, component, summaries, moved +2
    17.8  src/core/candidate.ts  — inFilesScope, createHash, POSIX, prefix, hex, moved +3
    15.8  src/view/static/index.html  [cross-language]  — color, quote, spelling, comparison, equals, selected +17
    15.7  src/view/server.ts  — TASKS_DIR, abs, Starting, prefix, shell, extra +6
    14.6  src/adapters/providers/claude-code/adapter.ts  — isAbsolute, createHash, ext, selected, zero, receives +9
    14.2  src/tools/depgraph.ts  — isAbsolute, quotePath, others, component, exclude, receives +7
    12.9  src/tools/impact.ts  — quotePath, refuses, excluded, abs, others, exclude +7
    12.2  src/core/gate.ts  — createHash, comparison, hide, begins, break, tested +10
    12.1  src/adapters/providers/copilot/adapter.ts  — isAbsolute, createHash, ext, selected, selects, shell +5
    11.9  src/adapters/providers/antigravity/adapter.ts  — isAbsolute, createHash, equals, delivers, shell, hex +5
    11.2  src/adapters/providers/codex/adapter.ts  — isAbsolute, createHash, selected, above, hex, body +3
    11.1  src/core/run-record.ts  — TASKS_DIR, notice, receives, caller, prefix, rewrite +5
    11.1  src/tools/run-role.ts  — exclude, notice, prefix, those, standard, above +10
    10.2  src/tools/lock.ts  — TASKS_DIR, break, put, hex, printed, moved +5
     9.2  src/adapters/filesystem/artifact-store.ts  — isAbsolute, createHash, POSIX, hex, part, update
     9.2  src/tools/candidate.ts  — quotePath, equals, abs, others, exclude, standard +3
     7.7  src/core/depgraph.ts  — ext, hide, others, selects, literal, existing +3
     6.8  src/core/impact.ts  — hide, literal, selector, told, moved, packs +4
Tests that exercise these identifiers:
    20.4  src/tools/gate.test.ts  — createHash, nFiles, beforeEach, toMatch, tested, above +13
    19.5  src/tools/current-candidate.test.ts  — stdinOf, nFiles, beforeEach, equals, those, printed +4
    18.5  src/tools/impact-pack.test.ts  — stdinOf, nFiles, beforeEach, toMatch, delivers, selector +1
    17.6  src/view/server.test.ts  — settleOrder, nFiles, toMatch, refuses, spelling, extra +5
    15.1  src/adapters/lexmap/git-working-tree.test.ts  — settleOrder, beforeEach, toMatch, extra, tracked, uncommitted +3
    14.5  src/tools/impact.test.ts  — nFiles, beforeEach, toMatch, receives, standard, told +7
    14.2  src/tools/depgraph.test.ts  — nFiles, toMatch, specs, component, delivers, notice +8
    13.6  src/core/lexmap/lexmap.test.ts  — settleOrder, spelling, excluded, put, quoted, shell +5
Documentation that mentions them (potential doc updates):
    14.0  process/prompts/system.md  — exclusions, scoped, components, hide, pre, zero +16
    14.0  template/process/prompts/system.md  — exclusions, scoped, components, hide, pre, zero +16
     9.7  process/input/hlr/HLR-000-asdlc.md  — begins, receives, tested, extra, stay, summaries +10
     9.4  process/PROCESS.md  — begins, selects, moves, receives, rewrite, summaries +10
     9.4  template/process/PROCESS.md  — begins, selects, moves, receives, rewrite, summaries +10
     5.1  README.md  — moves, shell, extra, told, part, single +3
     4.9  docs/VISION.md  — moving, moves, tested, standard, summaries, told +2
     3.6  process/prompts/roles/manager.md  — moving, rewrite, make, stay, part, alone
Sessions that talked about these names (transcripts, reports, verdicts):
    62.8  process/output/design/DDD-005-diff-as-commands.md  — diffCommandsText, diffOf, leftOutOfCommands, inFilesScope, isAbsolute, quotePath +48
    59.1  process/output/ledger/src.md  — diffOf, leftOutOfCommands, inFilesScope, readThroughCommands, stdinOf, quotePath +48
    58.9  process/output/tasks/T-036/build-progress.md  — diffCommandsText, diffOf, expectCommandsOnly, leftOutOfCommands, shellWord, inFilesScope +32
    39.2  process/output/llr/LLR-047.md  — inFilesScope, quotePath, markers, lies, pathspecs, exclusions +42
    32.8  process/output/design/DDD-004-diff-in-files.md  — inFilesScope, TASKS_DIR, quotePath, lies, pathspecs, exclusions +28
    19.4  process/output/tasks/T-035/build-progress.md  — inFilesScope, lies, pathspecs, exclusions, pathspec, glob +16
    18.1  process/output/design/DDD-002-impact.md  — createHash, pathspecs, moving, comparison, others, exclude +19
    18.0  process/output/tasks/T-023/build-progress.md  — comparison, excluded, components, hide, others, pre +23
