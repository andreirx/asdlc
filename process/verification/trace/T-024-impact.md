Candidate: 1a1b4e0037b0c505bde591d55e9c9fcc46ee1cd1+8645c9631c6f04737720a9c6237dd8e741c5280727073bacf21d94994927ee7a
Items: 48

# Impact set — T-024

Written by `asdlc impact`; rewritten at each run. The change: the start commit 1a1b4e0037b0c505bde591d55e9c9fcc46ee1cd1 → the working tree, without process/output/, process/verification/, process/.local/. Name every item (I-1, I-2, …) in the review and say what you checked for it.
The working tree has moved on since builder run T-024-builder-8: its candidate is now 1a1b4e0037b0c505bde591d55e9c9fcc46ee1cd1+95e956c9930f5201542a4bec3a2c4ad4922ce1e2a000bf2c3c7c7a6c5517f052.

## Facts

Facts: read from git and from the import statements of the source and test files (54 source files, 34 test files read). Scope: the lists cover relative imports resolved to source files; non-relative names (packages, built-ins, path aliases) are not followed.

Changed files: 41
- process/PROCESS.md — names no module
- process/VERSION — names no module
- process/input/decisions/DEC-019-level-T-013-T-020-T-021.md — names no module
- process/input/decisions/DEC-020-failure-mode-form.md — names no module
- process/input/decisions/DEC-021-levels-rule-3.md — names no module
- process/input/decisions/DEC-022-merge-T-025.md — names no module
- process/input/decisions/DEC-023-merge-T-035.md — names no module
- process/input/failure-modes/README.md — names no module
- process/input/human-2026-12-01-16-09.txt — names no module
- process/input/human-2026-12-01-16-15.txt — names no module
- process/input/human-2026-12-01-18-27.txt — names no module
- process/input/levels.md — names no module
- process/prompts/packs.md — names no module
- src/adapters/lexmap/git-working-tree.ts — source file, module src/adapters/lexmap
- src/cli/asdlc.ts — source file, module src/cli
- src/core/depgraph.test.ts — test file
- src/core/depgraph.ts — source file, module src/core
- src/core/gate.ts — source file, module src/core
- src/core/impact.test.ts — test file
- src/core/impact.ts — source file, module src/core
- src/core/level.test.ts — test file
- src/core/level.ts — source file, module src/core
- src/core/lexmap/lexmap.ts — source file, module src/core/lexmap
- src/core/record.ts — source file, module src/core
- src/core/run-record.ts — source file, module src/core
- src/tools/depgraph.ts — source file, module src/tools
- src/tools/gate.test.ts — test file
- src/tools/gate.ts — source file, module src/tools
- src/tools/impact-pack.test.ts — test file
- src/tools/impact.test.ts — test file
- src/tools/impact.ts — source file, module src/tools
- src/tools/level.test.ts — test file
- src/tools/level.ts — source file, module src/tools
- src/tools/orient.ts — source file, module src/tools
- src/tools/orientation.test.ts — test file
- src/tools/run-role.ts — source file, module src/tools
- src/tools/start-commit.test.ts — test file
- template/process/PROCESS.md — names no module
- template/process/input/failure-modes/README.md — names no module
- template/process/input/levels.md — names no module
- template/process/prompts/packs.md — names no module

Limits of the graph (imports or files that can hide an edge or a linked test): none

No failure-modes file for src/adapters/lexmap (process/input/failure-modes/src.md not found).
No failure-modes file for src/cli (process/input/failure-modes/src.md not found).
No failure-modes file for src/core (process/input/failure-modes/src.md not found).
No failure-modes file for src/core/lexmap (process/input/failure-modes/src.md not found).
No failure-modes file for src/tools (process/input/failure-modes/src.md not found).

### Items

- **I-1** — touched module src/adapters/lexmap: changed: src/adapters/lexmap/git-working-tree.ts; direct dependents: src/cli, src/tools, src/view; reach: src/cli, src/tools, src/view
- **I-2** — touched module src/cli: changed: src/cli/asdlc.ts; direct dependents: none; reach: none
- **I-3** — touched module src/core: changed: src/core/depgraph.ts, src/core/gate.ts, src/core/impact.ts, src/core/level.ts, src/core/record.ts, src/core/run-record.ts; direct dependents: src/adapters/activity, src/adapters/lexmap, src/adapters/providers/antigravity, src/adapters/providers/claude-code, src/adapters/providers/codex, src/adapters/providers/copilot, src/application/ports, src/cli, src/core/lexmap, src/tools, src/view; reach: src/adapters/activity, src/adapters/clock, src/adapters/filesystem, src/adapters/lexmap, src/adapters/providers/antigravity, src/adapters/providers/claude-code, src/adapters/providers/codex, src/adapters/providers/copilot, src/application/ports, src/cli, src/core/lexmap, src/tools, src/view
- **I-4** — touched module src/core/lexmap: changed: src/core/lexmap/lexmap.ts; direct dependents: src/adapters/lexmap, src/cli, src/tools, src/view; reach: src/adapters/lexmap, src/cli, src/tools, src/view
- **I-5** — touched module src/tools: changed: src/tools/depgraph.ts, src/tools/gate.ts, src/tools/impact.ts, src/tools/level.ts, src/tools/orient.ts, src/tools/run-role.ts; direct dependents: src/cli; reach: src/cli
- **I-6** — dependent module src/adapters/activity: depends directly on src/core
- **I-7** — dependent module src/adapters/clock: through other modules on src/core
- **I-8** — dependent module src/adapters/filesystem: through other modules on src/core
- **I-9** — dependent module src/adapters/providers/antigravity: depends directly on src/core
- **I-10** — dependent module src/adapters/providers/claude-code: depends directly on src/core
- **I-11** — dependent module src/adapters/providers/codex: depends directly on src/core
- **I-12** — dependent module src/adapters/providers/copilot: depends directly on src/core
- **I-13** — dependent module src/application/ports: depends directly on src/core
- **I-14** — dependent module src/view: depends directly on src/adapters/lexmap, src/core, src/core/lexmap
- **I-15** — test src/adapters/activity/capture.test.ts: imports src/application/ports/provider-runner.ts, which reaches src/core/run-record.ts; requirements: none
- **I-16** — test src/adapters/lexmap/git-working-tree.test.ts: imports src/adapters/lexmap/git-working-tree.ts; requirements: none
- **I-17** — test src/adapters/providers/antigravity/adapter.test.ts: imports src/application/ports/provider-runner.ts, which reaches src/core/run-record.ts; requirements: LLR-019
- **I-18** — test src/adapters/providers/claude-code/adapter.test.ts: imports src/application/ports/provider-runner.ts, which reaches src/core/run-record.ts; requirements: LLR-019
- **I-19** — test src/adapters/providers/codex/adapter.test.ts: imports src/application/ports/provider-runner.ts, which reaches src/core/run-record.ts; requirements: LLR-019
- **I-20** — test src/adapters/providers/stop.test.ts: imports src/application/ports/provider-runner.ts, which reaches src/core/run-record.ts; requirements: LLR-023, LLR-024
- **I-21** — test src/core/assignments.test.ts: imports src/core/task.ts, which reaches src/core/record.ts; requirements: LLR-001, LLR-022
- **I-22** — test src/core/depgraph.test.ts: changed; requirements: LLR-031, LLR-032, LLR-033, LLR-034, LLR-035
- **I-23** — test src/core/impact.test.ts: changed; requirements: LLR-3, LLR-007, LLR-008, LLR-12, LLR-031, LLR-041, LLR-042, LLR-043
- **I-24** — test src/core/level.test.ts: changed; requirements: LLR-031, LLR-035, LLR-036, LLR-037, LLR-038, LLR-039
- **I-25** — test src/core/lexmap/diff-view.test.ts: imports src/core/lexmap/lexmap.ts; requirements: none
- **I-26** — test src/core/lexmap/eval.test.ts: imports src/core/lexmap/lexmap.ts; requirements: none
- **I-27** — test src/core/lexmap/lexmap.test.ts: imports src/core/lexmap/lexmap.ts; requirements: none
- **I-28** — test src/core/packs.test.ts: imports src/core/packs.ts, which reaches src/core/record.ts; requirements: none
- **I-29** — test src/core/record.test.ts: imports src/core/record.ts; requirements: none
- **I-30** — test src/core/task.test.ts: imports src/core/task.ts, which reaches src/core/record.ts; requirements: LLR-015
- **I-31** — test src/tools/current-candidate.test.ts: imports src/core/run-record.ts; requirements: LLR-018
- **I-32** — test src/tools/depgraph.test.ts: imports src/core/depgraph.ts; requirements: LLR-008, LLR-031, LLR-032, LLR-034, LLR-035
- **I-33** — test src/tools/gate.test.ts: changed; requirements: LLR-009, LLR-010, LLR-011, LLR-012, LLR-013, LLR-014, LLR-017, LLR-018, LLR-020, LLR-025, LLR-028, LLR-029, LLR-040, LLR-043, LLR-045, LLR-777, LLR-901, LLR-902, LLR-903
- **I-34** — test src/tools/impact-pack.test.ts: changed; requirements: LLR-044
- **I-35** — test src/tools/impact.test.ts: changed; requirements: LLR-001, LLR-031, LLR-041, LLR-043, LLR-901, LLR-902
- **I-36** — test src/tools/level.test.ts: changed; requirements: LLR-036, LLR-037, LLR-039
- **I-37** — test src/tools/lock.test.ts: imports src/tools/lock.ts, which reaches src/core/record.ts; requirements: LLR-007
- **I-38** — test src/tools/orientation.test.ts: changed; requirements: LLR-001, LLR-002, LLR-003, LLR-021, LLR-035, LLR-046
- **I-39** — test src/tools/run-role-provider-error.test.ts: imports src/tools/run-role.ts; requirements: LLR-019
- **I-40** — test src/tools/run-role-restart.test.ts: imports src/tools/candidate.ts, which reaches src/core/record.ts; requirements: LLR-008, LLR-017
- **I-41** — test src/tools/run-role-time-limit.test.ts: imports src/core/run-record.ts; requirements: LLR-022, LLR-023, LLR-024
- **I-42** — test src/tools/run-role.test.ts: imports src/core/run-record.ts; requirements: LLR-001, LLR-002, LLR-003, LLR-004, LLR-006, LLR-007, LLR-008, LLR-017, LLR-018
- **I-43** — test src/tools/start-commit.test.ts: changed; requirements: LLR-015, LLR-016, LLR-017, LLR-046
- **I-44** — test src/tools/stop.test.ts: imports src/tools/lock.ts, which reaches src/core/record.ts; requirements: LLR-024
- **I-45** — test src/view/server.test.ts: imports src/view/server.ts, which reaches src/adapters/lexmap/git-working-tree.ts; requirements: none
- **I-46** — finding F-017 (process/output/findings/F-017.md): `orient` leaves out of a pack an LLR whose `Task` cannot be read — names src/tools/orient.ts
- **I-47** — finding F-023 (process/output/findings/F-023.md): A Codex, Antigravity or Copilot run whose provider has a child does not end when it is stopped — names src/cli/asdlc.ts

## Hints (lexmap; not facts)

- **I-48** — lexical hints (lexmap; not facts): the section below; say which rows you opened and what you found

# Lexical neighbors of the candidate (hints, not facts)

Agent Manager tokenized the identifiers on the changed lines of the candidate (`git diff` plus untracked files) and lists UNCHANGED files that share rare identifiers with them. A shared identifier is a lexical match, not a resolved reference: use the list to decide what else to open; a row is not a finding by itself.

Index: 265 files, 7969 identifiers kept, 495 dropped as common (present in more than 20 files).
Candidate: 41 changed files, 973 rare identifiers on changed lines (449 common ones ignored).

Rows are pointers (score  path  — shared identifiers, heaviest first: rarity × shape); open what you judge relevant.

Code to open:
   127.3  src/core/layout.ts  — REVIEWER_EXCLUDED_DIRS, fileSafe, LOCAL_DIR, PROMPTS_DIR, activityRelPath, REVIEWER_EXCLUDED +20
   114.2  src/tools/candidate.ts  — isSymbolicLink, currentCandidate, resolveStartCommit, startCommitNotACommit, currentCandidateOfTask, NO_FILES +39
   105.1  src/view/server.ts  — DEFAULT_WORKING_TREE_PARAMS, buildMs, buildWorkingTreeLexmap, REVIEWS_DIR, TASKS_DIR, treeIdentity +62
    93.7  src/view/static/index.html  [cross-language]  — toFixed, forEach, changedPaths, findIndex, toLowerCase, toISOString +97
    92.8  src/adapters/providers/claude-code/adapter.ts  — isAbsolute, sessionSupport, suggestedPath, deliveryReceipt, completedAt, createHash +65
    85.5  src/adapters/providers/antigravity/adapter.ts  — isAbsolute, sessionSupport, suggestedPath, deliveryReceipt, completedAt, createHash +52
    82.4  src/adapters/providers/codex/adapter.ts  — isAbsolute, sessionSupport, suggestedPath, deliveryReceipt, completedAt, createHash +46
    78.9  src/adapters/providers/copilot/adapter.ts  — isAbsolute, suggestedPath, deliveryReceipt, completedAt, createHash, logPath +45
    66.8  src/application/ports/provider-runner.ts  — sessionSupport, deliveryReceipt, completedAt, logPath, RunResult, RunStatus +43
    61.7  src/cli/lexmap.ts  — noiseTokens, DEFAULT_WORKING_TREE_PARAMS, distinctTokens, toFixed, buildMs, buildWorkingTreeLexmap +24
    60.9  src/tools/lock.ts  — lengthMs, TASKS_DIR, isPlainName, releaseLock, takeLock, taskDir +40
    47.5  src/core/task.ts  — parseLevel, toUpperCase, BLANK_START_COMMIT, findIndex, toLowerCase, headerValue +23
    45.5  src/core/candidate.ts  — inFilesScope, LOCAL_DIR, VERIFICATION_DIR, OUTPUT_DIR, createHash, endsWith +23
    42.8  src/core/packs.ts  — packWords, parsePacks, forEach, ReadonlyMap, findIndex, indexOf +15
    37.3  src/core/lexmap/eval.ts  — ReadonlySet, ReadonlyMap, indexOf, rank, bound, cjs +33
    35.8  src/tools/init.ts  — LOCAL_DIR, PROMPTS_DIR, INPUT_DIR, createHash, RegExp, toISOString +19
    34.7  src/core/lexmap/tokenize.ts  — distinctTokens, ReadonlySet, toLowerCase, counting, scan, digit +25
    33.1  src/core/transcript.ts  — trimEnd, transcriptRelPath, completedAt, startedAt, indexOf, backticks +25
    30.8  src/cli/lexmap-eval.ts  — toFixed, buildMs, buildWorkingTreeLexmap, treeIdentity, flatMap, rank +16
    30.6  src/core/lexmap/diff-view.ts  — diffText, flatMap, hunkNeighbors, ReadonlySet, fall, splice +22
Tests that exercise these identifiers:
   203.6  src/tools/run-role.test.ts  — stdinOf, accountingOf, FakeProvider, nCandidate, nReviewer, RunRoleOutcome +104
   165.9  src/tools/current-candidate.test.ts  — nApproved, stdinOf, toContainEqual, FakeProvider, nCandidate, nReviewer +72
   159.5  src/tools/run-role-time-limit.test.ts  — leaseMs, accountingOf, activityRelPath, FakeProvider, RunRoleOutcome, dryRun +85
   112.8  src/tools/depgraph.test.ts  — asRoot, LLR031, o000, o644, readSourceFacts, toContainEqual +78
    86.2  src/view/server.test.ts  — byFile, afterAll, arrayContaining, targetDir, nThe, changedPaths +42
    80.9  src/core/lexmap/lexmap.test.ts  — changedFiles, noiseTokens, distinctTokens, noiseFloor, noiseShare, renderHunkNeighborsSection +55
    75.3  src/tools/stop.test.ts  — execPath, releaseLock, takeLock, nBuilder, runRole, writeFixtureAssignments +32
    68.0  src/tools/run-role-restart.test.ts  — execPath, afterAll, nCandidate, candidateOfTask, nBuilder, trimEnd +31
Documentation that mentions them (potential doc updates):
    85.8  process/prompts/system.md  — bounds, business, exclusions, inspected, staged, counterexamples +128
    85.8  template/process/prompts/system.md  — bounds, business, exclusions, inspected, staged, counterexamples +128
    68.8  process/input/hlr/HLR-000-asdlc.md  — addresses, demo, halves, worst, further, personal +101
    34.2  process/prompts/roles/manager.md  — addresses, addition, approves, overlap, sections, afterwards +51
    34.2  template/process/prompts/roles/manager.md  — addresses, addition, approves, overlap, sections, afterwards +51
    33.0  docs/VISION.md  — far, leak, proven, covered, saw, folders +46
    32.8  README.md  — evaluated, stand, took, folders, stands, planted +45
    19.1  process/prompts/roles/builder.md  — roots, afterwards, created, touch, corrections, dirs +26
Sessions that talked about these names (transcripts, reports, verdicts):
   263.8  process/output/design/DDD-002-impact.md  — bLLR, CandidateChangeOptions, contextLines, parseSources, placedRecord, WorkingTreeReadParams +167
   262.7  process/output/ledger/src.md  — placedRecord, TASK_STATUS_FILE, trackedDiffInFiles, withoutFences, foldPath, inFilesScope +237
   256.4  process/output/design/DDD-003-level.md  — CommonMark, levelRulesOf, mayMatchAnItem, NOT_YET_BA, possibleDecisions, readContained +175
   181.8  process/output/tasks/T-025/build-progress.md  — CandidateChangeOptions, idsNamedBy, impactLine, resolvedWithin, RunLaunch, writeImpact +163
   131.6  process/output/tasks/T-024/build-progress.md  — mayMatchAnItem, NOT_YET_BA, passingTask, withoutFences, modulesNamedBy, DecisionsRead +120
   114.6  process/output/tasks/T-023/build-progress.md  — modulesNamedBy, readFileCount, moduleOf, readSourceFacts, resolveRelative, buildGraph +128
   102.2  process/output/design/DDD-004-diff-in-files.md  — gitDiff, TASK_STATUS_FILE, trackedDiffInFiles, inFilesScope, resolveStartCommit, REVIEWER_EXCLUDED +90
   101.3  process/output/tasks/T-003/build-progress.md  — fileSafe, notPlainName, isPlainName, releaseLock, runRecord, takeLock +117
