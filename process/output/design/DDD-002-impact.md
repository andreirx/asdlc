Task: T-025

# DDD-002 — impact: where the impact set is computed, how the hints and the test links are read, how `run-role`, `orient` and the gate use the file

Implements LLR-041 to LLR-045 with their dated corrections (verified: `process/verification/reviews/V-req-T-025-3.md`).
This note settles only what those rules leave open: placement, the new dependency edge, the changes to carried-over
lexmap code, how test files are read, and where in `run-role` and the gate the new steps go. Evidence for the call
sites and the order of `run-role`: `process/verification/outputs/T-025/design-probe.txt` (§ numbers below).

## Consumers

- `asdlc impact --task <T> [--root]` (`src/cli/asdlc.ts`): a person or an agent; writes and prints the file (LLR-043).
- `run-role --role reviewer` (`src/tools/run-role.ts`): writes the file at every launch whose pack holds `impact`
  (LLR-044, correction), and through `orient` delivers it to the reviewer.
- `orient`'s `impact` selector (`src/tools/orient.ts` line 189 today): delivers the file only when its `Candidate` is
  the current candidate, with the notes of LLR-044.
- `asdlc gate` (`src/core/gate.ts` line 412 today): the `impact set` check (LLR-045 and its correction).
- The reviewer prompt (`process/prompts/roles/reviewer.md`) already asks for "I-1, I-2, …"; it is not changed.

## Ownership and flow

```
cli/asdlc.ts ─► tools/impact.ts ───────────────────────────────► core/impact.ts
run-role.ts  ─►  (reading: git changed files, source facts and        (policy: kinds of changed files, touched
                  test facts via tools/depgraph, findings, the          modules, items of LLR-042 in order, ids,
                  failure-modes files that exist, the lexmap hints      render of the file; the reader of the file's
                  via adapters/lexmap; writes the file)                 keys and ids; pure, no I/O)
orient.ts ───► reads the file; compares its Candidate (core/impact reader) with currentCandidateOfTask
tools/gate.ts ─► reads the file into GateFacts ─► core/gate.ts (the check; uses the core/impact reader)
```

1. `tools/impact` resolves the baseline with `resolveStartCommit` (`tools/candidate`, as `orient`'s `diff` does), and
   lists the changed files with `git diff --name-only --no-renames -z <baseline> -- . :(exclude)process/output
   :(exclude)process/verification :(exclude)process/.local` and `git ls-files -z --others --exclude-standard`, the
   untracked list filtered by the same three prefixes (LLR-041). Git failing, an unreadable start commit or a root
   that is not the repository's gives the unknown result with its reason.
2. It reads the source facts with `readSourceFacts` (`tools/depgraph`) and the test facts (Decision D-4).
3. It lists `process/output/findings/F-*.md` with their texts, and which failure-modes files exist (and their read
   errors) for the touched modules' first segments.
4. It builds the hints section (Decisions D-2, D-3).
5. It computes the current candidate (`currentCandidateOfTask`), the moved-tree line and the blank-start-commit words,
   exactly as `run-role` and the gate already do.
6. `core/impact` takes all of it as plain data and returns the item list and the text. `tools/impact` writes the text
   to `process/verification/trace/<T>-impact.md` (directory created when absent).

## Decisions

Decision D-1: the policy goes into a new `src/core/impact.ts` (pure), the reading into a new `src/tools/impact.ts`.
- Options: (a) `core/impact` + `tools/impact`, as `core/gate`/`tools/gate` and `core/depgraph`/`tools/depgraph`
  (ledger, T-004 and T-023); (b) everything in `tools/impact`; (c) the item rules inside `core/depgraph`.
- Recommendation (a). The item rules (kinds, order, ids, the "link unknown" cases, the empty change) are the part
  with the most oracles in LLR-041 to LLR-043; pure functions let each be tested with plain data, without git. The
  file's reader (`Candidate`, `Items`, the bold `I-<n>` lines) sits beside its writer in `core/impact`, so the gate and
  `orient` read with the same rule the tool writes with.
- Rejected (b): every oracle would need a git fixture; the gate and `orient` would import a reader from `tools`
  while `core/gate` must stay pure. Rejected (c): `core/depgraph` is the graph; findings, failure-modes files and item
  numbering are not graph facts, and `level` (T-024) would see code it does not use.
- Abstraction line: `core/impact` is a module of functions, no interface; users: `tools/impact`, `core/gate`,
  `tools/orient`; force: the file format is a contract between one writer and two readers.

Decision D-2: `tools/impact` imports `src/adapters/lexmap/git-working-tree.ts` directly. New edge:
`src/tools → src/adapters/lexmap`.
- Options: (a) the direct import; (b) the composition root (`cli/asdlc.ts`) passes a hints function into
  `runImpact` and into `run-role`'s dependencies (a narrow port); (c) copy the lexmap reading into `tools`.
- Recommendation (a). `src/tools` already imports an adapter that reads files and git (`adapters/activity`,
  probe §3); `adapters/lexmap` imports only `core`, `core/lexmap` and `adapters/activity` (probe §2), so the edge
  makes no cycle (`src/tools` is used by `src/cli` only). The lexmap reader is a local mechanism over the working tree,
  not a volatile external system: there is one implementation and no second one in view.
- Rejected (b): a port with one implementation and no ratified variation (system.md §5); it adds a dependency slot to
  `run-role` and to every test that builds `run-role`'s dependencies, for no named force. Rejected (c): two copies
  of the index reading would drift.
- This is a new dependency edge between modules: it is listed for the design gate (level B: human gate at design).

Decision D-3: two small, backward-compatible changes in the carried-over lexmap code, and no other.
- `readCandidateChanges(targetDir, basis, params, contextLines, excludeDirs?)` (`adapters/lexmap`) gains an optional
  last parameter: path prefixes given to both git calls as `:(exclude)<dir>` pathspecs and used to filter the
  untracked list. Absent, the calls are byte-for-byte today's (callers: `cli/lexmap.ts`, `view/server.ts`,
  `candidateLexicalHints`, probe §1).
- `renderHunkNeighborsSection(report, map, buildMs, treeIdentity?)` (`core/lexmap`): `buildMs` becomes
  `number | undefined`; with `undefined` the index line ends after the files-dropped part, without "built in … s"
  (LLR-043, same facts, same bytes). The tree identity is simply not passed. The two callers that pass a number are
  unchanged (probe §1, §9).
- The index for the hints is `buildWorkingTreeLexmap(root, { ...DEFAULT_WORKING_TREE_PARAMS, exclude })` with
  `exclude` matching `REVIEWER_EXCLUDED` or `process/verification/` (LLR-043).
- Options: (a) these two parameters; (b) filter the unified diff text in `tools/impact` by file sections, and cut the
  "built in" text with a pattern; (c) a new render function in `core/lexmap`.
- Recommendation (a). Rejected (b): a text filter on a diff and on a rendered line breaks silently when the lexmap
  text changes. Rejected (c): a second render of the same section would drift from the first.
- `candidateLexicalHints` (the reviewer-context function carried over from agent-manager) is not used and not
  changed: it diffs against `HEAD` and adds the builder-activity section, which LLR-043 excludes.

Decision D-4: test files are listed by `readSourceFacts` and parsed by a new `readTestFacts` in `tools/depgraph`; the
file-level walk is in `core/impact`.
- `readSourceFacts` keeps its result and adds `testFiles: readonly string[]` (the paths it already computes and drops,
  probe §6). `testFileCount` stays; `depgraph`'s output does not change. The hand-built facts in
  `src/core/depgraph.test.ts` line 10 add `testFiles: []` (fixture code, no expectation changed).
- `readTestFacts(root, testFiles)` reads each test file through the same real-path guard as source files and parses
  it with `parseSources`; it returns imports per file, the unreadable files with their reasons and the files with
  syntax errors, in the shape of the source facts.
- `core/impact` resolves each relative specifier of a test file, and of each source file on a chain, with
  `resolveRelative` (`core/depgraph`, exported) against the source files plus the deleted changed source files
  (LLR-042, correction). A breadth-first walk from the changed source files over the reversed file edges gives, for
  each linked test, the shortest chain, ties broken by path order. `buildGraph` is not changed: it keeps module edges
  only (probe §5), and the module items use it as it is.
- Options: (a) as above; (b) `readSourceFacts` parses test files too and `SourceFacts` carries them; (c)
  `tools/impact` lists files with git a second time.
- Rejected (b): every `depgraph` and `orient` run would parse 29 more files for nothing, and the shape `level`
  (T-024) reads would grow. Rejected (c): two listings of one tree can disagree; one listing is one fact.

Decision D-5: in `run-role`, the impact file is written inside `launch`, after the judging block computes the
candidate (line 193) and before `orient` builds the pack (line 206), and only when the role is `reviewer`, the pack
words at the task's level hold `impact`, and the request is not a dry run.
- The dry run is decided after the pack today (line 278); the write therefore checks `args.dryRun` itself (LLR-044:
  a dry run writes no impact file). A run that is "locked" is refused before `launch` (line 172) and writes none.
  "Already completed" is decided after the pack (line 220): the file is written, with the same bytes when nothing
  changed (LLR-044, correction), and the accounting comparison decides as before.
- The run-id lock is taken after the dry-run check (line 297). When another `run-role` took that run id first, the
  file has already been written; this is the same computation another reviewer launch makes, and one role runs at a
  time (PROCESS.md §2), so nothing is added for it.
- The line "Impact set written: <path> (<n> items)" goes into the run record through `RunLaunch` (a new optional
  field, `impactLine`, rendered like `timeLimit`), and into the dry-run text as "Impact set: not written (dry run)".
- Options: (a) inside `launch` as above; (b) before the unfinished-run check; (c) after the run lock.
- Rejected (b): a request refused as locked would write. Rejected (c): the pack is built before the lock, so the
  reviewer would receive the previous file.

Decision D-6: the gate reads the impact file in `tools/gate` and decides in `core/gate`; the digest is computed in core.
- `GateFacts` gains `impact: RecordText | undefined` (`process/verification/trace/<T>-impact.md`). `core/gate`
  reads its keys and ids with the `core/impact` reader, computes its sha256 the way `orient` computes a pack item's
  (`createHash('sha256')` over the text, as `core/candidate` already does in core, probe §7), and reads the placing run
  record's `impact` row with `accountingOf` (`core/run-record`) and `placedRecord` (probe §8).
- The check runs where the placeholder is (line 412), after `judged` and the independence block, and reuses the
  approved review and its placing run that those already found; the review's text is read with the id and range rule
  of LLR-045.
- Options: (a) as above; (b) `tools/gate` computes the digest and passes it in. Rejected (b): the digest must equal
  `orient`'s digest of the same text; one function in core over the text makes that one rule.

Decision D-7: the failure-modes file of a module is named by the first segment of its path, written in `core/impact`.
- LLR-042 kind 4 names the file LLR-037 names (`<first segment>.md`, none for `.`). `orient`'s `moduleOf`
  (`tools/orient` line 104) is the same rule but lives in `tools`, which `core` cannot import.
- Options: (a) a one-line `failureModesFileOf(module)` in `core/impact`; (b) move `moduleOf` into core and have
  `orient` import it.
- Recommendation (a). DEC-021: the owner declined to rule on what a module is; each tool's documentation says what it
  reads. Moving `moduleOf` is a change to `orient` that no LLR of this task asks for. The function's comment names
  LLR-037 and `orient`'s `moduleOf` as the same rule. When T-024 builds LLR-037, it uses the same function.

## State and failure cases

- Unknown change or unknown graph (LLR-041, LLR-042): `Items: unknown`, the reason, no item; `run-role` still
  launches the reviewer with that file; the gate reads `unknown`.
- Lexmap unavailable: the fact items stand, the hints section says "Unavailable: <reason>", no hint item.
- A test file that cannot be read, parsed or resolved: an item with "link unknown" and the fact line (LLR-042).
- The impact file rewritten after the deciding review: the gate reads `unknown` (LLR-045, correction).

## Preservation

- `asdlc depgraph` and `orient`'s `depslice` output: unchanged (D-4 adds a field the renderers do not read).
- `asdlc lexmap`, the viewer, `candidateLexicalHints`: unchanged calls (D-3 parameters are optional).
- The gate's other checks and the passing fixture: unchanged except the expectation LLR-045 names
  (`src/tools/gate.test.ts` line 106) and the passing fixture gaining an impact file and a placing run's row.
- `orient`'s other selectors and every non-reviewer pack: unchanged.
- Checks: `npm test`, `npm run typecheck`; the stored live outputs of LLR-041 to LLR-045.

## Verification

Unit tests in `src/core/impact.test.ts` (pure, every LLR-041 to LLR-043 oracle that needs no git), git-fixture
tests in `src/tools/impact.test.ts` (changed files, deleted files, unreadable test files, idempotent bytes, command
line), additions to `src/tools/orientation.test.ts` (LLR-044 notes), `src/tools/run-role.test.ts` (written at every
launch, out-of-scope change, dry run), `src/tools/gate.test.ts` (LLR-045 planted defect, counterexamples, format
cases, digest cases). Live outputs under `process/verification/outputs/T-025/` as the LLR oracles name them.

## Rejected as a whole

- An impact set computed by `orient` in memory, with no file: the gate could not check the review against what the
  reviewer saw (LLR-045), and `packs.md` names the file.
- One impact file per candidate (`<T>-<candidate>-impact.md`): the candidate does not identify an impact set
  (LLR-044, correction), and the digest check of LLR-045 already ties a review to the bytes it read.

## 2026-12-01 — the corrections of B-T-025-1, as built (T-025 implement, run T-025-builder-5)

The manager's disposition (task.md, "the design after challenge and rebuttal") takes two corrected options of
B-T-025-1. As built:

- **D-3, CH-1 (renames).** `readCandidateChanges(targetDir, basis, params, contextLines, options)` takes one options
  value, `CandidateChangeOptions { excludeDirs?, renames? }` (`src/adapters/lexmap/git-working-tree.ts`). `renames: false`
  adds `--no-renames` to both diff calls; `excludeDirs` becomes `:(exclude)<dir>` pathspecs and filters the untracked
  list. Absent, both calls are the previous ones: the adapter's own rename test is unchanged and passes. `tools/impact`
  passes `{ excludeDirs: IMPACT_EXCLUDED_DIRS, renames: false }`. Test: `src/tools/impact.test.ts`, "renames: false lists
  both paths …".
- **D-4 (test texts).** `readTestFacts` (`src/tools/depgraph.ts`) returns `texts` beside the imports; `core/impact` takes
  the ids with `requirementIdsOf` (`/\bLLR-(\d+)\b/g`, distinct, in id order). An unreadable test gives "link unknown …
  requirements: not read", never `none`. Tests: `src/core/impact.test.ts`, "two test files that differ only in their
  requirement comment …", and the unreadable cases.
- **D-7 wording.** `failureModesFileOf`'s comment names the shared first-segment convention with `orient`'s `moduleOf`,
  not one contract.

Not applied: **D-3, CH-2** (the impact index leaving out `process/output/tasks/*/runs/` and `*/status.md`). B-T-025-1
routes it to the human as a correction of LLR-043, and the manager's disposition does not take it. LLR-043's index rule
is built as verified (`REVIEWER_EXCLUDED` and `process/verification/`). F-033 states the point and its evidence.

## 2026-12-01 — revise round 1, after R-T-025-1 (run T-025-builder-6)

Three decisions change as the review's corrections require (task.md, disposition of R-T-025-1):

- **D-1, the shared prose-id rule.** `textNamesId` moves from `core/gate` to `core/record`, where the gate, `orient` and
  `core/impact` read it. `core/impact` no longer imports `core/gate`; only `core/gate` imports `core/impact` (the file's
  reader). There is no file-level cycle in `src/core` any more.
- **D-3, one more option in the lexmap reader.** `WorkingTreeReadParams.resolvedWithin` (optional, default off): a file is
  read only through a real path inside the repository that `exclude` does not match. Only `impact` sets it, for its index
  and for the untracked files of the change. The other callers' reads are unchanged. The hints index also leaves out the
  tasks' `runs/` folders and `status.md` files (F-033, LLR-043 correction).
- **D-5, the order in `run-role`.** For a new run, the run's lock is taken before the impact file is written, so a request
  that is refused as locked publishes nothing; the later lock step skips a lock this run already holds. The judging call
  gets `Files` as missing when `task.md` has none.

`tools/impact` writes only into the repository's own `process/verification/trace/` (no folder on the way and no existing
file may be a link), and reads findings and failure-modes files only through real paths inside the repository and outside
`REVIEWER_EXCLUDED`. `readTestFacts` applies the same exclusion. `runImpact` returns the file's bytes for standard output
and the location for standard error.

## 2026-12-01 — revise round 2, after R-T-025-2 (run T-025-builder-7)

**D-5, a refused refresh stops the launch.** In `run-role`, when `writeImpact` reports no task record or a refused
destination, the launch returns `not-launched` with the reason before `orient` builds the pack and before the "already
completed" comparison; the lock taken for the new run is released by the existing `finally`. A published file with
`Items: unknown` continues to the launch. R-T-025-2 changes 2 and 3 (link-resolved checks on more read paths, hard-linked
destinations) are not in this task: F-034 (task.md, disposition of R-T-025-2).
