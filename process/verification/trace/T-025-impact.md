Candidate: 7758593412c3908440663e9350732dc5d748ed8a+03b7c30f41fd6f58ba92be716f6373425b9754d1d0058921103500ef1bd7f762
Items: 47

# Impact set — T-025

Written by `asdlc impact`; rewritten at each run. The change: the start commit 7758593412c3908440663e9350732dc5d748ed8a → the working tree, without process/output/, process/verification/, process/.local/. Name every item (I-1, I-2, …) in the review and say what you checked for it.

## Facts

Facts: read from git and from the import statements of the source and test files (52 source files, 32 test files read). Scope: the lists cover relative imports resolved to source files; non-relative names (packages, built-ins, path aliases) are not followed.

Changed files: 28
- process/PROCESS.md — names no module
- process/input/decisions/DEC-020-failure-mode-form.md — names no module
- process/input/decisions/DEC-021-levels-rule-3.md — names no module
- process/input/failure-modes/README.md — names no module
- process/input/human-2026-12-01-16-09.txt — names no module
- process/input/human-2026-12-01-16-15.txt — names no module
- process/input/levels.md — names no module
- src/adapters/lexmap/git-working-tree.ts — source file, module src/adapters/lexmap
- src/cli/asdlc.ts — source file, module src/cli
- src/core/depgraph.test.ts — test file
- src/core/depgraph.ts — source file, module src/core
- src/core/gate.ts — source file, module src/core
- src/core/impact.test.ts — test file
- src/core/impact.ts — source file, module src/core
- src/core/lexmap/lexmap.ts — source file, module src/core/lexmap
- src/core/record.ts — source file, module src/core
- src/core/run-record.ts — source file, module src/core
- src/tools/depgraph.ts — source file, module src/tools
- src/tools/gate.test.ts — test file
- src/tools/gate.ts — source file, module src/tools
- src/tools/impact-pack.test.ts — test file
- src/tools/impact.test.ts — test file
- src/tools/impact.ts — source file, module src/tools
- src/tools/orient.ts — source file, module src/tools
- src/tools/run-role.ts — source file, module src/tools
- template/process/PROCESS.md — names no module
- template/process/input/failure-modes/README.md — names no module
- template/process/input/levels.md — names no module

Limits of the graph (imports or files that can hide an edge or a linked test): none

No failure-modes file for src/adapters/lexmap (process/input/failure-modes/src.md not found).
No failure-modes file for src/cli (process/input/failure-modes/src.md not found).
No failure-modes file for src/core (process/input/failure-modes/src.md not found).
No failure-modes file for src/core/lexmap (process/input/failure-modes/src.md not found).
No failure-modes file for src/tools (process/input/failure-modes/src.md not found).

### Items

- **I-1** — touched module src/adapters/lexmap: changed: src/adapters/lexmap/git-working-tree.ts; direct dependents: src/cli, src/tools, src/view; reach: src/cli, src/tools, src/view
- **I-2** — touched module src/cli: changed: src/cli/asdlc.ts; direct dependents: none; reach: none
- **I-3** — touched module src/core: changed: src/core/depgraph.ts, src/core/gate.ts, src/core/impact.ts, src/core/record.ts, src/core/run-record.ts; direct dependents: src/adapters/activity, src/adapters/lexmap, src/adapters/providers/antigravity, src/adapters/providers/claude-code, src/adapters/providers/codex, src/adapters/providers/copilot, src/application/ports, src/cli, src/core/lexmap, src/tools, src/view; reach: src/adapters/activity, src/adapters/clock, src/adapters/filesystem, src/adapters/lexmap, src/adapters/providers/antigravity, src/adapters/providers/claude-code, src/adapters/providers/codex, src/adapters/providers/copilot, src/application/ports, src/cli, src/core/lexmap, src/tools, src/view
- **I-4** — touched module src/core/lexmap: changed: src/core/lexmap/lexmap.ts; direct dependents: src/adapters/lexmap, src/cli, src/tools, src/view; reach: src/adapters/lexmap, src/cli, src/tools, src/view
- **I-5** — touched module src/tools: changed: src/tools/depgraph.ts, src/tools/gate.ts, src/tools/impact.ts, src/tools/orient.ts, src/tools/run-role.ts; direct dependents: src/cli; reach: src/cli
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
- **I-24** — test src/core/lexmap/diff-view.test.ts: imports src/core/lexmap/lexmap.ts; requirements: none
- **I-25** — test src/core/lexmap/eval.test.ts: imports src/core/lexmap/lexmap.ts; requirements: none
- **I-26** — test src/core/lexmap/lexmap.test.ts: imports src/core/lexmap/lexmap.ts; requirements: none
- **I-27** — test src/core/packs.test.ts: imports src/core/packs.ts, which reaches src/core/record.ts; requirements: none
- **I-28** — test src/core/record.test.ts: imports src/core/record.ts; requirements: none
- **I-29** — test src/core/task.test.ts: imports src/core/task.ts, which reaches src/core/record.ts; requirements: LLR-015
- **I-30** — test src/tools/current-candidate.test.ts: imports src/core/run-record.ts; requirements: LLR-018
- **I-31** — test src/tools/depgraph.test.ts: imports src/core/depgraph.ts; requirements: LLR-008, LLR-031, LLR-032, LLR-034, LLR-035
- **I-32** — test src/tools/gate.test.ts: changed; requirements: LLR-009, LLR-010, LLR-011, LLR-012, LLR-013, LLR-014, LLR-017, LLR-018, LLR-020, LLR-025, LLR-028, LLR-029, LLR-043, LLR-045, LLR-777, LLR-901, LLR-902, LLR-903
- **I-33** — test src/tools/impact-pack.test.ts: changed; requirements: LLR-044
- **I-34** — test src/tools/impact.test.ts: changed; requirements: LLR-001, LLR-031, LLR-041, LLR-043, LLR-901, LLR-902
- **I-35** — test src/tools/lock.test.ts: imports src/tools/lock.ts, which reaches src/core/record.ts; requirements: LLR-007
- **I-36** — test src/tools/orientation.test.ts: imports src/tools/orient.ts; requirements: LLR-001, LLR-002, LLR-003, LLR-021, LLR-035
- **I-37** — test src/tools/run-role-provider-error.test.ts: imports src/tools/run-role.ts; requirements: LLR-019
- **I-38** — test src/tools/run-role-restart.test.ts: imports src/tools/candidate.ts, which reaches src/core/record.ts; requirements: LLR-008, LLR-017
- **I-39** — test src/tools/run-role-time-limit.test.ts: imports src/core/run-record.ts; requirements: LLR-022, LLR-023, LLR-024
- **I-40** — test src/tools/run-role.test.ts: imports src/core/run-record.ts; requirements: LLR-001, LLR-002, LLR-003, LLR-004, LLR-006, LLR-007, LLR-008, LLR-017, LLR-018
- **I-41** — test src/tools/start-commit.test.ts: imports src/core/run-record.ts; requirements: LLR-015, LLR-016, LLR-017
- **I-42** — test src/tools/stop.test.ts: imports src/tools/lock.ts, which reaches src/core/record.ts; requirements: LLR-024
- **I-43** — test src/view/server.test.ts: imports src/view/server.ts, which reaches src/adapters/lexmap/git-working-tree.ts; requirements: none
- **I-44** — finding F-017 (process/output/findings/F-017.md): `orient` leaves out of a pack an LLR whose `Task` cannot be read — names src/tools/orient.ts
- **I-45** — finding F-023 (process/output/findings/F-023.md): A Codex, Antigravity or Copilot run whose provider has a child does not end when it is stopped — names src/cli/asdlc.ts
- **I-46** — finding F-033 (process/output/findings/F-033.md): Run records can still move the impact set's hint rows: C-T-025-1 CH-2 has no disposition — names T-025; names src/tools/impact-pack.test.ts, src/tools/impact.ts

## Hints (lexmap; not facts)

- **I-47** — lexical hints (lexmap; not facts): the section below; say which rows you opened and what you found

# Lexical neighbors of the candidate (hints, not facts)

Agent Manager tokenized the identifiers on the changed lines of the candidate (`git diff` plus untracked files) and lists UNCHANGED files that share rare identifiers with them. A shared identifier is a lexical match, not a resolved reference: use the list to decide what else to open; a row is not a finding by itself.

Index: 258 files, 7872 identifiers kept, 473 dropped as common (present in more than 20 files).
Candidate: 28 changed files, 675 rare identifiers on changed lines (402 common ones ignored).

Rows are pointers (score  path  — shared identifiers, heaviest first: rarity × shape); open what you judge relevant.

Code to open:
   108.6  src/core/layout.ts  — fileSafe, LOCAL_DIR, PROMPTS_DIR, activityRelPath, notPlainName, REVIEWER_EXCLUDED +15
   104.6  src/tools/candidate.ts  — isSymbolicLink, currentCandidate, resolveStartCommit, startCommitNotACommit, currentCandidateOfTask, statusText +34
    88.8  src/view/server.ts  — DEFAULT_WORKING_TREE_PARAMS, isDirectory, buildMs, buildWorkingTreeLexmap, REVIEWS_DIR, treeIdentity +52
    83.3  src/adapters/providers/claude-code/adapter.ts  — isAbsolute, sessionSupport, suggestedPath, deliveryReceipt, completedAt, createHash +52
    76.4  src/adapters/providers/codex/adapter.ts  — isAbsolute, sessionSupport, suggestedPath, deliveryReceipt, completedAt, createHash +40
    76.2  src/adapters/providers/antigravity/adapter.ts  — isAbsolute, sessionSupport, suggestedPath, deliveryReceipt, completedAt, createHash +39
    73.6  src/adapters/providers/copilot/adapter.ts  — isAbsolute, suggestedPath, deliveryReceipt, completedAt, createHash, logPath +39
    69.9  src/view/static/index.html  [cross-language]  — toFixed, changedPaths, findIndex, toISOString, startedAt, bold +74
    62.4  src/application/ports/provider-runner.ts  — sessionSupport, deliveryReceipt, completedAt, logPath, RunResult, RunStatus +37
    60.7  src/cli/lexmap.ts  — noiseTokens, DEFAULT_WORKING_TREE_PARAMS, distinctTokens, toFixed, buildMs, buildWorkingTreeLexmap +23
    48.5  src/tools/lock.ts  — lengthMs, isPlainName, releaseLock, takeLock, taskDir, headerValue +25
    32.8  src/core/packs.ts  — packWords, parsePacks, ReadonlyMap, findIndex, indexOf, parenthesis +7
    31.8  src/core/candidate.ts  — LOCAL_DIR, VERIFICATION_DIR, OUTPUT_DIR, createHash, headerValue, readHeader +19
    29.9  src/tools/init.ts  — LOCAL_DIR, PROMPTS_DIR, INPUT_DIR, RegExp, createHash, toISOString +14
    29.3  src/cli/lexmap-eval.ts  — toFixed, buildMs, buildWorkingTreeLexmap, treeIdentity, flatMap, stats +14
    27.2  src/adapters/filesystem/artifact-store.ts  — realRoot, isAbsolute, createHash, ENOTDIR, realpath, sep +14
    26.3  src/core/lexmap/eval.ts  — ReadonlyMap, indexOf, excluded, splice, candidates, extension +22
    25.6  src/core/transcript.ts  — trimEnd, transcriptRelPath, completedAt, indexOf, startedAt, rendered +14
    25.4  src/tools/stop.ts  — notPlainName, isPlainName, _000, headerValue, readHeader, refused +12
    23.6  src/core/lexmap/diff-view.ts  — flatMap, diffText, hunkNeighbors, splice, render, break +16
Tests that exercise these identifiers:
   202.0  src/tools/run-role.test.ts  — stdinOf, accountingOf, FakeProvider, nThe, nCandidate, nReviewer +98
   193.2  src/tools/start-commit.test.ts  — setStatus, nStart, nApproved, stdinOf, FakeProvider, nCandidate +85
   164.8  src/tools/current-candidate.test.ts  — nApproved, stdinOf, FakeProvider, nCandidate, nReviewer, RunRoleOutcome +70
   159.5  src/tools/run-role-time-limit.test.ts  — leaseMs, accountingOf, activityRelPath, FakeProvider, RunRoleOutcome, dryRun +81
    84.8  src/view/server.test.ts  — byFile, arrayContaining, nThe, targetDir, nHLR, changedPaths +37
    82.5  src/tools/depgraph.test.ts  — o000, o644, readSourceFacts, toHaveLength, nAcceptance, nFiles +63
    81.4  src/tools/orientation.test.ts  — nApproved, nStatus, arrayContaining, nThe, nHLR, trimEnd +45
    80.0  src/tools/stop.test.ts  — execPath, releaseLock, takeLock, nBuilder, o755, runRole +33
Documentation that mentions them (potential doc updates):
    57.9  process/prompts/system.md  — bounds, inspected, staged, counterexamples, address, clear +86
    57.9  template/process/prompts/system.md  — bounds, inspected, staged, counterexamples, address, clear +86
    48.3  process/input/hlr/HLR-000-asdlc.md  — addresses, worst, further, proposes, suite, analysis +70
    28.3  README.md  — evaluated, stand, took, folders, suite, planted +37
    26.6  docs/VISION.md  — far, leak, saw, folders, had, saying +36
    23.2  process/prompts/roles/manager.md  — addresses, addition, bears, edge, move, necessary +33
    23.2  template/process/prompts/roles/manager.md  — addresses, addition, bears, edge, move, necessary +33
    12.1  process/prompts/roles/builder.md  — created, touch, incomplete, included, using, Actual +15
Sessions that talked about these names (transcripts, reports, verdicts):
   255.6  process/output/design/DDD-002-impact.md  — bLLR, CandidateChangeOptions, contextLines, parseSources, placedRecord, WorkingTreeReadParams +153
   170.8  process/output/tasks/T-025/build-progress.md  — CandidateChangeOptions, idsNamedBy, impactLine, resolvedWithin, RunLaunch, writeImpact +148
   164.4  process/output/ledger/src.md  — placedRecord, graphModuleOf, moduleOf, readSourceFacts, readTestFacts, resolveStartCommit +160
    89.1  process/output/tasks/T-023/build-progress.md  — readFileCount, buildGraph, moduleOf, readSourceFacts, resolveRelative, SourceFacts +97
    86.4  process/output/tasks/T-003/build-progress.md  — fileSafe, notPlainName, isPlainName, releaseLock, runRecord, takeLock +95
    85.5  process/output/design/DDD-001-depgraph.md  — readContained, moduleOf, testFileCount, ImportFact, SourceFacts, sourceFiles +90
    65.0  process/output/tasks/T-007/build-progress.md  — resolveStartCommit, parsePacks, BLANK_START_COMMIT, candidateOfTask, writeFixtureAssignments, readHeader +69
    64.3  process/output/llr/LLR-043.md  — buildWorkingTreeLexmap, currentCandidateOfTask, renderHunkNeighborsSection, REVIEWER_EXCLUDED, isPlainName, BLANK_START_COMMIT +58
