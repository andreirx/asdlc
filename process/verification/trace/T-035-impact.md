Candidate: 2217f6c64ecd40357c1ccde00e604879312c246d+d43fbc1d4a094fe69bddd6c5acf2752d6b32cda25a87d2b5caf71dd64778e7f5
Items: 13

# Impact set — T-035

Written by `asdlc impact`; rewritten at each run. The change: the start commit 2217f6c64ecd40357c1ccde00e604879312c246d → the working tree, without process/output/, process/verification/, process/.local/. Name every item (I-1, I-2, …) in the review and say what you checked for it.

## Facts

Facts: read from git and from the import statements of the source and test files (54 source files, 34 test files read). Scope: the lists cover relative imports resolved to source files; non-relative names (packages, built-ins, path aliases) are not followed.

Changed files: 5
- process/prompts/packs.md — names no module
- src/tools/orient.ts — source file, module src/tools
- src/tools/orientation.test.ts — test file
- src/tools/start-commit.test.ts — test file
- template/process/prompts/packs.md — names no module

Limits of the graph (imports or files that can hide an edge or a linked test): none

No failure-modes file for src/tools (process/input/failure-modes/src.md not found).

### Items

- **I-1** — touched module src/tools: changed: src/tools/orient.ts; direct dependents: src/cli; reach: src/cli
- **I-2** — dependent module src/cli: depends directly on src/tools
- **I-3** — test src/tools/current-candidate.test.ts: imports src/tools/run-role.ts, which reaches src/tools/orient.ts; requirements: LLR-018
- **I-4** — test src/tools/depgraph.test.ts: imports src/tools/orient.ts; requirements: LLR-008, LLR-031, LLR-032, LLR-034, LLR-035
- **I-5** — test src/tools/impact-pack.test.ts: imports src/tools/orient.ts; requirements: LLR-044
- **I-6** — test src/tools/orientation.test.ts: changed; requirements: LLR-001, LLR-002, LLR-003, LLR-021, LLR-035, LLR-046
- **I-7** — test src/tools/run-role-provider-error.test.ts: imports src/tools/run-role.ts, which reaches src/tools/orient.ts; requirements: LLR-019
- **I-8** — test src/tools/run-role-time-limit.test.ts: imports src/tools/run-role.ts, which reaches src/tools/orient.ts; requirements: LLR-022, LLR-023, LLR-024
- **I-9** — test src/tools/run-role.test.ts: imports src/tools/orient.ts; requirements: LLR-001, LLR-002, LLR-003, LLR-004, LLR-006, LLR-007, LLR-008, LLR-017, LLR-018
- **I-10** — test src/tools/start-commit.test.ts: changed; requirements: LLR-015, LLR-016, LLR-017, LLR-046
- **I-11** — finding F-017 (process/output/findings/F-017.md): `orient` leaves out of a pack an LLR whose `Task` cannot be read — names src/tools/orient.ts
- **I-12** — finding F-035 (process/output/findings/F-035.md): The reviewer's pack of a long task is larger than the provider accepts: its diff covers the whole repository since the task's start commit — names T-035; names src/tools/orient.ts

## Hints (lexmap; not facts)

- **I-13** — lexical hints (lexmap; not facts): the section below; say which rows you opened and what you found

# Lexical neighbors of the candidate (hints, not facts)

Agent Manager tokenized the identifiers on the changed lines of the candidate (`git diff` plus untracked files) and lists UNCHANGED files that share rare identifiers with them. A shared identifier is a lexical match, not a resolved reference: use the list to decide what else to open; a row is not a finding by itself.

Index: 263 files, 7968 identifiers kept, 494 dropped as common (present in more than 20 files).
Candidate: 5 changed files, 82 rare identifiers on changed lines (171 common ones ignored).

Rows are pointers (score  path  — shared identifiers, heaviest first: rarity × shape); open what you judge relevant.

Code to open:
    36.0  src/adapters/lexmap/git-working-tree.ts  — REVIEWER_EXCLUDED, execFileAsync, maxBuffer, quotePath, RegExp, pathspec +16
    31.7  src/tools/impact.ts  — REVIEWER_EXCLUDED, execFileAsync, maxBuffer, quotePath, RegExp, renames +10
    30.6  src/core/layout.ts  — REVIEWER_EXCLUDED_DIRS, REVIEWER_EXCLUDED, TASKS_DIR, RegExp, pathspec, summaries +1
    30.1  src/tools/candidate.ts  — NO_FILES, execFileAsync, maxBuffer, quotePath, minus, equals +8
    25.1  src/tools/depgraph.ts  — REVIEWER_EXCLUDED, execFileAsync, maxBuffer, quotePath, exclude, rev +7
    20.4  src/tools/gate.ts  — execFileAsync, maxBuffer, quotePath, RegExp, abs, rel +1
    15.4  src/view/server.ts  — TASKS_DIR, minus, abs, refused, basis, nor +4
    13.8  src/core/lexmap/lexmap.ts  — quotePath, halves, minus, renames, excluded, exclude +10
    13.6  src/core/level.ts  — NO_FILES, RegExp, literal, notes, too, leaves
    10.3  src/core/candidate.ts  — inFilesScope, part
     9.8  src/view/static/index.html  [cross-language]  — color, equals, select, basis, literal, put +9
     7.5  src/core/run-record.ts  — TASKS_DIR, notice, receives, rewrite, part, notes +1
     6.8  src/core/impact.ts  — RegExp, literal, selector, ids, notes, leaves
     6.4  src/core/gate.ts  — RegExp, corrected, nor, hold, ids, leaves
     6.2  src/tools/lock.ts  — TASKS_DIR, put, half, part, hold
     6.1  src/tools/run-role.ts  — refused, exclude, notice, basis, standard, those +2
     4.5  src/tools/level.ts  — NO_FILES, rel
     4.3  src/core/depgraph.ts  — ext, literal, part, hold, leaves
     4.1  src/tools/init.ts  — RegExp, rel
     4.1  package-lock.json  [cross-language]  — color, glob, exclude, lib, make, fixture
Tests that exercise these identifiers:
    30.8  src/tools/impact.test.ts  — nStart, nHLR, nLog, nOwner, nLevel, afterEach +15
    29.2  src/tools/run-role.test.ts  — nAcceptance, RegExp, toBeUndefined, nLog, nOwner, nLevel +11
    27.6  src/tools/impact-pack.test.ts  — nHLR, nAcceptance, RegExp, nLog, nOwner, nLevel +9
    27.5  src/tools/current-candidate.test.ts  — nHLR, nAcceptance, toBeUndefined, nLog, nOwner, nLevel +9
    23.9  src/tools/run-role-time-limit.test.ts  — nAcceptance, toBeUndefined, nLog, nOwner, nLevel, afterEach +8
    22.8  src/tools/gate.test.ts  — nHLR, nLog, nOwner, nLevel, afterEach, beforeEach +9
    22.5  src/tools/stop.test.ts  — nAcceptance, RegExp, nLog, nOwner, nLevel, afterEach +4
    19.9  src/tools/lock.test.ts  — toBeUndefined, nLog, nOwner, nLevel, afterEach, beforeEach +5
Documentation that mentions them (potential doc updates):
     9.1  process/prompts/system.md  — business, exclusions, scoped, select, delivers, nor +8
     9.1  template/process/prompts/system.md  — business, exclusions, scoped, select, delivers, nor +8
     6.4  process/input/hlr/HLR-000-asdlc.md  — halves, receives, extra, plus, summaries, committed +4
     5.8  process/PROCESS.md  — receives, nor, rewrite, tracked, plus, selector +4
     5.8  template/process/PROCESS.md  — receives, nor, rewrite, tracked, plus, selector +4
     2.9  AGENTS.md  — corrected, rewrite, summaries, ids, notes
     2.9  template/AGENTS.md  — corrected, rewrite, summaries, ids, notes
     2.9  process/prompts/roles/manager.md  — nor, rewrite, make, part, too
Sessions that talked about these names (transcripts, reports, verdicts):
    53.6  process/output/design/DDD-004-diff-in-files.md  — gitDiff, TASK_STATUS_FILE, trackedDiffInFiles, inFilesScope, REVIEWER_EXCLUDED, TASKS_DIR +31
    37.2  process/output/tasks/T-035/build-progress.md  — gitDiff, TASK_STATUS_FILE, trackedDiffInFiles, inFilesScope, lies, business +21
    36.0  process/output/ledger/src.md  — TASK_STATUS_FILE, trackedDiffInFiles, inFilesScope, lies, pathspec, glob +28
    23.5  process/output/llr/LLR-046.md  — inFilesScope, bak, lies, unscoped, business, exclusions +22
    15.1  process/output/tasks/T-025/build-progress.md  — REVIEWER_EXCLUDED, exclusions, renames, excluded, refused, delivers +13
    14.6  process/output/design/DDD-002-impact.md  — REVIEWER_EXCLUDED, renames, refused, exclude, delivers, basis +13
    11.3  process/output/tasks/T-002/build-progress.md  — REVIEWER_EXCLUDED_DIRS, excluded, exclude, tracked, plus, selector +6
    11.3  process/output/tasks/T-003/build-progress.md  — halves, equals, renames, excluded, refused, delivers +12
