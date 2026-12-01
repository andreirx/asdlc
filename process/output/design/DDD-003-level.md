Task: T-024

# DDD-003 — level: where the proposal is computed, how the gate gets it, and which existing helpers it reuses

Implements LLR-036 to LLR-040 with their dated corrections (verified: `process/verification/reviews/V-req-T-024-3.md`).
This note settles only what those rules leave open: placement, how the gate gets the same computation, the path and
fence readers it shares with existing code, and the contained reads. Evidence for the call sites and helpers:
`process/verification/outputs/T-024/design-probe.txt` (§ numbers below).

## Consumers

- `asdlc level --task <T> [--root]` (`src/cli/asdlc.ts`, a new `case 'level'`): a person, the manager setting `Level`
  (PROCESS.md §2), an agent. Prints only (LLR-039).
- `asdlc gate --task <T>` (`src/core/gate.ts`): the new `level` check at every level (LLR-040); through the gate, the
  planted-defect suite of T-031.
- Not changed: `orient`'s `depslice` (LLR-035 path reading), `impact` (T-025), `depgraph`'s output.

## Ownership and flow

```
cli/asdlc.ts ─► tools/level.ts ──────────────────────────────────────► core/level.ts
tools/gate.ts ─► tools/level.ts (gatherLevelInput) ─► GateFacts.level ─► core/gate.ts ─► core/level.ts
                 (reading: task.md Files given by the caller, source      (policy: path → modules and touched files,
                  facts via tools/depgraph, a stat per path, levels.md,    rule 1, severity sections, reach rules 3–5,
                  the failure-modes files of the touched modules)          lower bound, unknown, lowering decisions,
                                                                           the comparison, the text; pure, no I/O)
```

1. The caller reads `task.md` and passes the `Files` words (or `undefined` when there is none); the command reads
   `status.md` and the decisions, the gate already has both in `GateFacts` (`status`, `decisions`, §4).
2. `tools/level.gatherLevelInput(root, scope)` reads the source facts with `readSourceFacts` (`tools/depgraph`); stats
   each scope path for "is an existing directory" (as `depgraphAround` does); reads `process/input/levels.md`; computes
   the touched modules with `core/level` (step 3 needs them) and reads each one's failure-modes file once.
3. `core/level.proposeLevel(input)` returns a `Proposal`: the level (`A`–`D`), whether it is a lower bound and the
   highest level the unread items could give, or unknown with the reason; the reasons, each with its `levels.md` rule
   number; the facts read per path and per failure-modes file; the not-judged lines; the unread items.
4. `core/level.compareLevel(proposal, recorded, decisions, task)` returns the comparison of LLR-039 (at least, lowered
   by, lower, unknown) with the deciding file or the possible members.
5. The command renders both with `core/level.renderLevel`. `core/gate` turns the comparison into the check, the
   finding `<T>:level` and the unknown keys (LLR-040).

## Decisions

Decision D-1: the policy goes into a new `src/core/level.ts` (pure), the reading into a new `src/tools/level.ts`.
- Options: (a) `core/level` + `tools/level`, the split of gate, depgraph and impact (ledger, T-004, T-023, T-025);
  (b) the rules inside `core/depgraph`; (c) the rules inside `core/gate`.
- Recommendation (a). The proposal has the most oracles of the five LLRs (rule 1 both ways, sections, reach, lower
  bound); pure functions test them with plain data. Both new files sit in modules that exist (`src/core`,
  `src/tools`), so the graph keeps its modules and edges (§5): the live oracles of LLR-036 and LLR-038 (`Files: src/`
  touches 14 modules) stay true after the build.
- Rejected (b): `core/depgraph` is the graph; `levels.md`, failure-modes files and decisions are not graph facts, and
  `impact` and `orient` would import code they do not use. Rejected (c): the command would import its policy from the
  gate, and `core/gate` already holds every other check (606 lines, `wc -l` at HEAD a48ec31).
- Abstraction line: `core/level` is a module of functions, no interface; users: `tools/level`, `core/gate`; force:
  LLR-040's "one computation, two callers".

Decision D-2: the gate gets the level input as plain data in `GateFacts` and computes the proposal in `core/gate`
through `core/level`.
- Options: (a) `GateFacts.level?: LevelInput`, gathered by `tools/gate` with `tools/level.gatherLevelInput`, decided
  in `core/gate` with `proposeLevel` and `compareLevel`; (b) `tools/gate` computes the comparison and passes the result
  in `GateFacts`; (c) the gate runs `asdlc level` as a child process and reads its text.
- Recommendation (a). It is how the impact file reaches the gate (DDD-002 D-6): the tool gathers, the core decides, and
  the mapping to pass / finding / unknown and to unknown keys stays testable without a repository. `GateFacts.level`
  is optional so that the gate's existing pure tests, which build `GateFacts` by hand, stay unchanged: absent means the
  check is `unknown` with the reason "the level input was not gathered".
- Rejected (b): part of the check's policy (which unread items count, the lowering decisions) would move into
  `tools`. Rejected (c): a second process and a parse of human text where a function call does.
- Cost: every gate run reads and parses every source file (the `typescript` library loads once per process). Measured
  in the implementation and stored with the live outputs.

Decision D-3: the path reading of LLR-036 is a new function in `core/level`, built on the folding of `core/depgraph`;
`modulesNamedBy` (LLR-035) is not changed.
- Options: (a) a new `scopePathNames` in `core/level`, with `core/depgraph`'s private `normalize` exported as
  `foldPath` (same body; its contract: fold `.` and `..` segments, `undefined` when the path leaves the root);
  (b) a flag on `modulesNamedBy`; (c) a copy of the folding in `core/level`.
- Recommendation (a). LLR-036 differs from LLR-035 in two rules (a non-source or test file names no module; a file in
  a directory that is not a module names a new one); one function per rule keeps `depslice` exactly as verified. The
  folding is the same rule for both, so it has one body. The rename is local: `normalize` has no caller outside
  `core/depgraph` (§1), and the new name says what it does.
- Rejected (b): one function with two readings behind a flag; a wrong flag changes the builder's slice. Rejected (c):
  two foldings that can drift apart.

Decision D-4: the file-level importers (rule 4, C against D) are computed in `core/level` from the source facts;
`DepGraph` is not changed.
- Options: (a) in `core/level`, walk `SourceFacts.imports` and resolve each relative specifier with the exported
  `resolveRelative` (LLR-032); (b) add the file edges to `DepGraph` in `buildGraph`.
- Recommendation (a): only `level` needs file edges; `buildGraph` keeps its contract and its callers (`depgraph`,
  `depslice`, `impact`) are untouched. The walk stops at the first importer found, which is all the reason line names.
- Rejected (b): a type change in a contract three tools read, for one reader.

Decision D-5: fenced code is recognised by one reader in `core/record`, which keeps line numbers.
- Options: (a) a new exported `linesOutsideFences(text): { line: number; text: string }[]` in `core/record`, and the
  private `withoutFences` rewritten as `linesOutsideFences(text).map(l => l.text).join('\n')`; (b) a second fence rule
  in `core/level`; (c) `withoutFences` as it is.
- Recommendation (a). LLR-037 names sections and unreadable lines by line number, and both the severity reader and the
  `irreversible:` reader (LLR-038) leave fenced blocks out; `withoutFences` drops lines, so its output has other line
  numbers. One rule for "inside a fence" serves the record header reader and `level`. The rewrite keeps
  `withoutFences`'s output the same for every input; `src/core/record.test.ts` is the preservation check.
- Rejected (b): two CommonMark fence rules that can disagree on the same file. Rejected (c): wrong line numbers.

Decision D-6: `levels.md` and the failure-modes files are read with `tools/impact`'s `readInside`, exported, with an
optional folder the real path must stay in.
- Options: (a) export `readInside` (and the `Read` result type) from `tools/impact`, with an optional `within` argument
  (a repository folder); `tools/level` passes `process/input/failure-modes` for a failure-modes file and nothing for
  `levels.md`; (b) a fourth contained-read helper in `tools/level` (beside `readIn` in `tools/gate`, `readInside` in
  `tools/impact`, `readContained` in `tools/orient`).
- Recommendation (a). `readInside` already separates absent (`ENOENT`, `ENOTDIR`) from unreadable with the reason, and
  reads only through a real path inside the repository (ledger, T-025 revise round 1): that is LLR-037's "file absent"
  against "cannot be read". `within` adds LLR-037's "a path that leaves `process/input/failure-modes/` through a link".
  Without the argument the function behaves as today, so `impact` is unchanged.
- Rejected (b): another copy of the absence rule that the T-025 review had to correct in three places.

Decision D-7: the rule `level <T> = <L>` is read in `core/level`, beside the comparison; the merge rule stays in
`core/gate`.
- Options: (a) `levelRulesOf(rules, task): Level[]` in `core/level`, with the split on `;` and `,` of `approvesMerge`
  and `textNamesId` (`core/record`) for the possible members; (b) next to `approvesMerge` in `core/gate`.
- Recommendation (a): the command needs it and must not import the gate's policy (D-1). Each rule keeps one reader:
  merge approvals in `core/gate`, lowered levels in `core/level`.

## Details recorded, not decisions

- `failureModesFileOf` (`core/impact`, §1) names the file of a graph module; `core/level` imports it, so `impact` and
  `level` read the same file for the same module. `core/impact` does not import `core/level` (§3): no cycle.
- `Proposal` is a sum type: `{ kind: 'unknown'; reason; partA?: true }` or `{ kind: 'level'; level; lowerBound?:
  { couldGive: 'A' | 'B'; items } }`, plus the reasons, facts, not-judged lines. The comparison is one of `at-least`,
  `lowered`, `lower`, `unknown`, each with only its own data.
- The output's sections, in order: opening line; Reasons; Facts read (opening with the LLR-034 scope statement);
  Not judged by the tool; Unknown (left out when empty); Recorded. Lines sorted as `core/depgraph` sorts (`byString`).
- In the gate, `Severity` is listed as an unknown key of each failure-modes file whose severity is unknown or "at
  least"; `Rules` of each possible lowering decision; nothing for an unknown graph (LLR-040).
- CLI: `case 'level'` reads `--task`; no `--task` gives the usage on standard error and exit 2; a task id that is not a
  plain name gives the reason and exit 2 (`isPlainName`), as `gate` does.

## State and failure cases

- No `status.md`: the command prints one line, exit 0; the gate already returns early for it.
- `task.md` absent or without `Files`: the proposal is unknown ("task.md names no Files"); rule 1 is still judged on
  nothing, so it gives nothing.
- Git cannot list files, or the root is not the repository's: the graph is unknown; rule 1 is judged; the proposal is
  A when rule 1 matches, unknown otherwise (LLR-038).
- A file under `process/input/` that cannot be read (`levels.md`, a failure-modes file): named with the reason; the
  severity case is unknown (LLR-037), `levels.md` unreadable makes rule 1 give nothing and says so.
- Nothing is written by `level`; the gate writes its own file as before.

## Preservation

- `depgraph` and `depgraph --around` print the same bytes (the `foldPath` rename changes no body); `src/core/depgraph.test.ts`
  and `src/tools/depgraph.test.ts` pass unchanged.
- The record header reader reads the same headers (D-5); `src/core/record.test.ts` passes unchanged.
- `impact` reads as before (D-6, `within` absent); `src/tools/impact.test.ts` and `src/core/impact.test.ts` pass unchanged.
- The gate's existing tests pass unchanged (LLR-040: the passing fixture proposes D; the not-evaluated names test does
  not name the removed placeholder, §6). A test whose expectation changes is named with its reason.

## Must not change

- `process/input/` (task.md).
- `modulesNamedBy`, `buildGraph`, `DepGraph`, `renderDepgraph`, `renderAround`: their behavior (D-3, D-4).
- `orient`, its selectors and `moduleOf`; `run-role`; `impact`'s output; `PROCESS.md` and `packs.md` with their template
  copies.
- Every other `asdlc` command, its output and its exit codes; the usage text beyond the `level` line(s).
- The gate's other checks; `NOT_YET_BA` loses only `level against dependency reach`.

## Verification

The oracles of LLR-036 to LLR-040 and their corrections: pure unit tests of `core/level` (paths, rule 1 both ways,
sections, reach, lower bound, comparison, rendering); `tools/level` and command tests on `T-024-*` git fixtures; gate
tests in `src/tools/gate.test.ts` (planted defect, counterexamples, format cases, rule 1 through the gate); the live
runs of LLR-039 and LLR-040 (the gate ones in a `T-024-*` clone), stored under `process/verification/outputs/T-024/`
with the time a gate run takes on this repository; `npm test` and `npm run typecheck`.

## 2026-12-01 — entry (T-024 implement, run T-024-builder-6): D-2 as corrected by B-T-024-1, and the conditions built

- **D-2, corrected (C-T-024-1, conceded in B-T-024-1; task.md "the design after challenge and rebuttal").** The flow's
  sentence "`GateFacts.level` is optional … absent means the check is `unknown` with the reason 'the level input was not
  gathered'" is replaced: `GateFacts.level: LevelInput` is required (`src/core/gate.ts`), `tools/gate.gatherFacts` always
  fills it with `gatherLevelInput(root, scope)` (the `Files` words of the `task.md` it already reads, or `undefined`),
  and `gatherLevelInput` returns every read failure as data (the `unknown` or `not-root` source facts, an unreadable
  `levels.md` or failure-modes file) and never throws for them. `core/gate` always runs `proposeLevel` and
  `compareLevel`. The earlier premise "the gate's existing pure tests build `GateFacts` by hand" was not so: every gate
  test goes through `runGate` on a repository fixture.
- **D-3 condition:** `scopePathNames` rejects an absolute path itself (`foldPath` does not).
- **D-4 wording:** "only `level` needs file edges" reads "only `level` needs a file importer in `core/level`";
  `core/impact` builds its own reverse file edges. The placement is as recommended.
- **D-6 condition:** `within` is one more guard after the existing ones (`src/tools/impact.ts`, `readInside`); a
  failure-modes file that links to a sibling folder inside the repository is not read (test in
  `src/tools/level.test.ts`), and `readInside` without `within` reads that link as before.
- One detail the note did not state: `gatherLevelInput` stats a scope path for "existing directory" only when it is not
  absolute, so `/abs/x` is never looked up outside the root.

## 2026-12-01 — entry (T-024 revise round 1, run T-024-builder-7, after R-T-024-1)

The four required changes and the decision of task.md (disposition of R-T-024-1), as built. Each closes its class with
one rule.

1. **One line end (change 1).** `linesOutsideFences` (`core/record`, D-5) now gives each line without its line end, so
   a CRLF file reads as its LF form, line for line. Every reader of `level` (sections, `Severity` lines, the
   `irreversible:` list) goes through it. Consequence for the D-5 preservation line: `withoutFences`'s output now has no
   `\r`; its one user, the bookkeeper-filled header regex, trims its value, so `readHeader` reads the same headers
   (`src/core/record.test.ts` passes unchanged).
2. **A failed read is never absence (change 2).** Rule: in `level`'s inputs, only `ENOENT`/`ENOTDIR` mean absent; any
   other failure is a fact the policy treats as unread. Where it applies:
   - `levels.md` unreadable: for a scope with a path, an unread item that could give A (the decision taken in task.md:
     a lower bound, possibly A; what the other facts prove stands).
   - `task.md` and `status.md` unreadable: named with the reason (`gatherLevelInput` now reads `task.md` itself, so the
     command and the gate use one reading; the command names an unreadable `status.md` instead of "no task").
   - a decision file not read, or the folder not listed: a possible decision (below), so "no decision lowers it" is
     never concluded over it.
   - a scope path whose `stat` failed: `ScopePath.kindUnknown`; the graph settles the kind when it lists the path as a
     source file or lists source files under it; otherwise the path is unread and could give A.
   `LevelInput` gains `decisions: DecisionsRead` (texts, unreadable, unlisted), and `scope` carries the reason it is
   unknown; `core/gate` compares with `f.level.decisions`.
3. **Possible decisions (change 3).** `levelRulesOf` returns the readable levels and the rules that name the task's level
   with no readable level (`level T-024 = Z`); `possibleDecisions` lists those, the decisions with no readable `Rules`
   that name the task, and the unread ones. The comparison carries them whatever its verdict; the command prints them
   under "Unknown" and the gate lists them as unknown keys.
4. **The facts that explain the proposal (change 4).** `SeverityRead` carries its sections (heading, line, each
   `Severity` line read and each unreadable line); "Facts read" prints them. Each unresolved or non-literal import,
   unreadable file and file with syntax errors is its own unread item with file and line, and the comparison's unknown
   reason names the items that could raise the level.

## 2026-12-01 — entry (T-024 revise round 2, run T-024-builder-8, after R-T-024-2)

The three corrections of R-T-024-2 (task.md, disposition), as built; each closes its class with one rule.

1. **Granting is exact, identifying is loose.** `levelRulesOf` grants a lowering only for `level <T> = <L>`. A rule that
   holds the word `level` and the task id as a whole token (not preceded or followed by a word character or `-`), and
   is not that grant, is unreadable (`level T-024: C`, `level T-024 = Z`). A `Rules` value that is absent or the word
   `unknown` reads as unread, so a decision with it whose text names the task is a possible decision. `Rules: none`,
   `level T-0240 = C` and a `gate …` rule stay non-possible.
2. **The level check's scope names its record.** `LevelInput.scope`, when unknown, carries `record`: the `task.md` whose
   `Files` key could not be read (unreadable, or read without `Files`; not when absent). `core/gate` lists
   `{record, Files}` from it, so the key comes from the input the check used, once.
3. **One eligibility rule for rule 1.** `mayMatchAnItem` (a path inside the repository: not absolute, folding does not
   leave the root) is what `overlap` and the unread-`levels.md` case both use: only an eligible scope path makes an
   unread `levels.md` an item that could give A. The fact "the scope names no module" is printed only when no path is
   unclassified.
