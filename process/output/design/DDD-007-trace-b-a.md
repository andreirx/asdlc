Task: T-027

# DDD-007 — the trace at B and A: where the facts come from, where the policy sits, how the gate and `asdlc trace` use it

Implements LLR-051, LLR-052 and LLR-053 with their dated corrections (verified: `process/verification/reviews/
V-req-T-027-2.md`). This note settles only what the rules leave open: the facts and who reads them, the module of the
policy, how test cases are found, how the existing level-C code stays byte-for-byte the same, and how the tests build a
level-B fixture. Evidence: `process/verification/outputs/T-027/design-probe.txt` (§ below) and `specify-baseline.txt`.

## Consumers

- `asdlc trace` (`runTrace`, `src/tools/gate.ts` line 168): writes `process/verification/trace/<T>.md`. The trace
  verifier's pack reads that file (packs.md `trace`).
- `asdlc gate` (`gatherFacts`, `runGate`, `src/tools/gate.ts`): the `trace` check of `evaluateGate`
  (`src/core/gate.ts` lines 368–381). `gatherFacts` is the only builder of `GateFacts` (DDD-006 §3, unchanged).
- The tests: `src/tools/gate.test.ts` runs both. The passing fixture (lines 63–88) is at C; 30 `setStatus` calls set
  it to B or A (lines 116 to 1359, most in the T-026 block), and many of those tests expect exit 0 or an exact finding
  list. Its `src/a.ts` is committed and names no requirement, its test case `it('a returns 2', …)` names none
  either (the id is in a comment on line 1, outside the call). At B the new check would give `trace:nocode:LLR-901`;
  at A also `trace:test:src/a.test.ts`. D-6 settles this.
- `src/cli/asdlc.ts` line 49: the usage line says "task → test links (level C)".
- Nothing else uses `traceLinks` or `renderTrace` (`grep -rln` over `src/`: only `src/tools/gate.ts` and
  `src/core/gate.ts`).

## Ownership and flow

```
tools/trace.ts (new)  gatherTraceDepth(root, task, statusText, testsListed)  → TraceDepthFacts       D-2, D-3
  ├─ resolveStartCommit (tools/candidate) → basis; changedFiles (tools/impact, exported) → the change
  ├─ readInside (tools/impact) for each changed source file and each test file read
  ├─ testCasesOf (tools/trace, on parseTypeScript of tools/depgraph) → per file: cases, or a syntax error   D-4
  └─ readdir of process/output/llr, process/output/tasks, process/input/hlr → requirement file names

tools/gate.ts  gatherFacts → GateFacts.traceDepth (required)            runTrace → traceFileOf (core/gate)  D-5
core/trace.ts (new)  traceAtDepth(input) → DepthTrace;  depthFindings(trace, level);  renderDepthTrace(…)   D-1
core/gate.ts   trace check: level C/D → today's code, unchanged; B/A → core/trace                          D-5
```

Policy is in `core/trace` (which ids exist, what a link is, the rule of absence, the flag, what is derived, which
finding each level gives); `tools/trace` only reads files, git and the syntax tree (the ledger rule of T-004:
"a new check goes into `evaluateGate` with its fact added to `GateFacts`; the tool only gathers").

## Decisions

Decision D-1: the B/A policy goes in a new module `src/core/trace.ts`. It imports `core/record` (`readHeader`,
`headerList`, `headerValue`, `textNamesId`, `linesOutsideFences`) and `core/impact` (`changedKind`); `core/gate` imports
it. No cycle: `core/trace` imports neither `core/gate` nor any tool. LLR-011's `traceLinks` and `renderTrace` stay in
`core/gate`, untouched; the module's header says so ("the trace at B and A; the level-C links are `traceLinks` in
`core/gate`"). Options: (a) a new `core/trace` (recommended); (b) the new code inside `core/gate` (already the largest
file, 722 lines; the B/A trace is a separate rule set with its own renderer); (c) move `traceLinks` and
`renderTrace` into `core/trace` too. (c) gives one honest home for all trace rules but changes the code LLR-051 P-1
and LLR-053 P-1 hold byte-for-byte; it is a move with no requirement behind it. Abstraction line: `core/trace` — users:
`evaluateGate` and `runTrace`; force: one rule set, two callers (LLR-051 "the same code computes the links for
`asdlc trace` and for the gate"); simpler alternative (b) rejected for the size and the mix of two rule sets.

Decision D-2: the facts are one plain value, `TraceDepthFacts`, defined in `core/trace` and filled by `tools/trace`:
- `baseline`: the words naming the change's basis (`the start commit <id>` or `HEAD (no start commit recorded)`), with
  the `BLANK_START_COMMIT` words when the line is blank (ledger, T-007 revise round 1: every tool that falls back to
  `HEAD` says so). The B/A trace file prints it in one line under the title.
- `change`: `{ kind: 'known', code: CodeItem[], changedTests: string[] }` or `{ kind: 'unknown', reason }` with
  LLR-041's reasons (`startCommitNotACommit`, "git could not list the changes: …"). A `CodeItem` is `{ path, text }` or
  `{ path, unreadable }`. A changed source file (`changedKind` = `source`) that does not exist is left out (deleted,
  LLR-051); one whose existence could not be read (`existsUnknown`) is a `CodeItem` with `unreadable` (rule of absence).
- `testCases`: for each file of `Tests` ∪ `changedTests` that exists, in path order: `{ kind: 'cases', cases }` or
  `{ kind: 'unknown', reason }` (unreadable, or "does not parse"). A case is `{ line, title, callText, describeTitles }`
  (D-4). A `Tests` file that does not exist is not read: LLR-011's `trace:missing` reports it.
- `requirementFiles`: the file names of `process/output/llr/`, `process/output/tasks/` (folders) and
  `process/input/hlr/`, each a list or `{ unreadable: reason }`. Which names are ids is `core/trace`'s rule (D-3).
`GateFacts` gets `readonly traceDepth: TraceDepthFacts`, required, as `level` and `assignments` are, gathered on every
gate run (the gate already parses every source file, ledger T-024). The task's `HLR` and `Tests` lines, its LLRs, the
possible members and the `Tests` texts are the existing fields (`taskRecord`, `llrs`, `unassignedLlrs`, `tests`).
Options: (a) one required value, gathered always (recommended); (b) gathered only when the tool reads `Level` B or A.
(b) puts a level decision in the tool and gives the core two shapes to handle; the cost of (a) at C is one `git diff`
and the parse of the listed test files.

Decision D-3: which names are requirement ids (core/trace, LLR-052). An LLR id: a name `<id>.md` under
`process/output/llr/`, `README.md` left out. A task id: a folder name under `process/output/tasks/`. An HLR id: a name
`<id>.md` under `process/input/hlr/`, `README.md` left out, gives `<id>`, and also its leading `<letters>-<digits>` when
the rest begins with `-` (`HLR-000-asdlc.md` gives `HLR-000-asdlc` and `HLR-000`, §2). A test case has a requirement
when `textNamesId(text, id)` holds for one of these ids. When a folder cannot be listed, a case that names none of the
ids read is `unknown` (rule of absence), naming the folder. To keep the cost low, `core/trace` first takes the tokens
of the form `<letters>-<digits>` from the text and tests only those ids against `textNamesId`; the result is the same
as testing every id. Options: (a) as above (recommended); (b) any token of the form `LLR-n`, `T-n`, `HLR-n` is a
requirement, whether a file exists or not. (b) contradicts LLR-052 ("an id with no such file … is not a requirement").

Decision D-4: test cases come from the TypeScript syntax tree, in `tools/trace`. `tools/depgraph` keeps the only
loader of `typescript` (ledger, T-023) and exports a parse helper, `parseTypeScript(texts)` → the source files and the
paths with syntax errors; `parseSources` is rewritten on it with the same results (its tests are the preservation
check). `testCasesOf` walks each file:
- A call is a test call when its callee is the identifier `it` or `test`, or a property chain that starts with one of
  them and whose other names are `only`, `skip`, `todo`, `each`, `concurrent`; or a call whose callee is such a call
  (`it.each(table)('title', fn)`). The inner `it.each(table)` is not a test case when it is itself the callee of a
  call: only the outer call counts. `describe` calls are found by the same rule with `describe` as the root.
- `line`: the 1-based line of the call's first character. `title`: the first argument's value when it is a string or
  a no-substitution template literal, else its source text. `callText`: the call's full source text.
  `describeTitles`: the first argument's source text of every enclosing `describe` call, outermost first.
- A file with a syntax error gives `{ kind: 'unknown', reason: 'does not parse' }` and no cases (LLR-052 "Unknown").
`core/trace` joins `callText` and `describeTitles` into the case's text and applies the id rule and the `DERIVED` flag
to it. Options: (a) the syntax tree (recommended); (b) a regular expression on lines. (b) cannot find the enclosing
`describe` calls, nor a call that spans lines, nor the `.each` forms.

Decision D-5: the gate and `asdlc trace` branch on the level; the level-C code is not changed.
- In `evaluateGate`, the existing trace block runs as today when the level is C (and D is `not evaluated`, as today).
  At B and A a new block runs instead: it calls `traceLinks` (LLR-011's findings: `trace:task`, `trace:<LLR>`,
  `trace:missing`, with LLR-011's rule for an unreadable `Tests`) and `traceAtDepth`; then `depthFindings(trace, level)`
  gives the B findings (`hlr`, `nocode`) and, at A, the reverse ones (`test`, `code`, `parent`); each goes through
  `find(…, 'verified', …)`. The result is `finding`, else `unknown` (a step or item `unknown` that the level needs, or
  possible members), else `pass`; `pending` before `built`, as today. At B an `unknown` test case does not make the
  check `unknown` (LLR-053). The unread keys go to `unknown` once (`unknownOnce`).
- `runTrace` reads `status.md` (as today) and calls a new `traceFileOf(task, statusText, links, depth)` in
  `core/gate`, which decides by `Level` (read as `evaluateGate` reads it): B or A → `renderDepthTrace` of `core/trace`;
  C or D → today's `renderTrace`, unchanged; unreadable → today's `renderTrace` with the line "Level could not be read:
  the level-C links only" after the title. `traceFileOf` is in `core/gate` because `renderTrace` is there and
  `core/trace` must not import `core/gate`.
- The detail at `pass` (LLR-053): "<LLR> → <code> → <tests>" joined by "; ", then "; <n> derived items listed by
  `asdlc trace` in process/verification/trace/<T>.md". The words "listed by `asdlc trace`" are added to LLR-053's
  "<n> derived items listed in …": the gate does not write that file, and a reader must not take the detail for a
  statement that the file is current. The count is the gate's own.
Options for the gate branch: (a) a separate B/A block (recommended); (b) one block with level conditions inside.
(b) mixes the C path that must stay byte-for-byte with the new one; (a) leaves the C block's text as it is.

Decision D-6: the test fixture becomes a B-ready task, without changing an expectation. In `passingTask` of
`src/tools/gate.test.ts`: after the fixture's commit and before the candidate is computed, `src/a.ts` is rewritten to
`// LLR-901\nexport const a = (): number => 2;\n` (a tracked file modified against `HEAD`, the fixture's baseline,
so it is in the change), and the committed test case reads `it('a returns 2 (LLR-901)', () => {});`. At C nothing
changes: LLR-011's link is file-level and the file still names LLR-901; the candidate is computed after the rewrite.
At B the task then has HLR-000 → LLR-901 → `src/a.ts` → `src/a.test.ts`, no derived item, so every existing test at B
and A passes the trace check as it does today. Options: (a) as above (recommended); (b) keep the fixture and change
the expectations of the B and A tests. (b) makes the passing fixture fail the new check, which is a planted defect,
not a passing task. The new B/A tests write their own files after this.

Decision D-7: where the new tests go. Pure policy (links, the rule of absence, ids, flag, derived items, findings by
level, rendering): `src/core/trace.test.ts`, on plain `TraceDepthFacts` values, no repository. Test-case extraction
(forms of `it`/`test`/`describe`, `.each`, lines, syntax error): `src/tools/trace.test.ts`. The gate and `asdlc trace`
end to end on a git fixture (LLR-051's B fixture, LLR-053's planted defect at A with `--enforce`, the waiver, the C
file byte-for-byte, `Start commit: zzz`): `src/tools/gate.test.ts`, on `passingTask` (D-6). The manager adds
`Tests: src/core/trace.test.ts src/tools/trace.test.ts src/tools/gate.test.ts` to task.md (T-027 has no `Tests` line).

Decision D-8: what stays out. No change to `orient`, `run-role`, packs or prompts (the trace verifier's prompt already
describes B and A). `src/cli/asdlc.ts` changes only its usage line ("task → test links (level C)" becomes "task → test
at C; HLR → LLR → code → test and derived items at B and A"). `changedFiles` of `tools/impact` is exported unchanged;
`gatherImpactInput` is not refactored. No new dependency.

## Rejected alternatives

- A separate `asdlc trace --depth` or a second trace file at B: LLR-051 writes the same file, chosen by the level.
- Hunk-level code items (only changed lines name a requirement): LLR-052 "Not in this rule" keeps a code item a file.
- Reading the import graph for code → test links: LLR-051 link 4 is through the LLR, with no import analysis.

## Preservation

- LLR-051 P-1, LLR-053 P-1: the level-C trace file and check, byte-for-byte: the existing trace tests of
  `src/tools/gate.test.ts` and the four format cases (all at C) pass unchanged; a new test runs `runTrace` at C on the
  B fixture and compares with `renderTrace` of the same facts.
- `parseSources` and `depgraph`'s output: the tests of `src/tools/depgraph.test.ts` and `src/core/depgraph.test.ts`
  pass unchanged after D-4's helper.
- `impact`: exporting `changedFiles` changes no behavior; `src/tools/impact.test.ts` passes unchanged.
- LLR-053 P-2: `asdlc gate --task T-026` gives no new trace finding. §1 shows each accepted B task's LLRs named by at
  least one changed source file (by `grep -w`, which is wider than `textNamesId` for task ids, §7: it takes
  `R-T-026-1` as naming T-026; LLR-051's live oracle expects `src/tools/gate.ts` listed as derived, `specify-baseline.txt` §6). The B tasks
  without a start commit are all `proposed` (§4): their trace is `pending`.

## Verification

The oracles of LLR-051 to LLR-053 and their corrections, by the files of D-7; `npm test` and `npm run typecheck`; live,
in a `T-027-*` temporary clone after the build: `asdlc trace --task T-026` (the task's exit) and `asdlc gate --task
T-026`, stored under `process/verification/outputs/T-027/`.

## 2026-12-01 — correction (run T-027-builder-5, the manager's disposition of F-040)

D-5's step from LLR to test is no longer LLR-011's link at B and A: `testLinksOf` (`core/gate`) computes it with
`textNamesId` over the `Tests` texts, and the gate's B/A branch gives `<T>:trace:<LLR-id>` from the depth's test step,
so the row and the finding are one link set. `traceLinks` and the C block are unchanged. `textNamesId` (`core/record`)
takes an id followed by `:` and white space or the end of the text (LLR-051 correction). The stored comparison of the
gate of every task before and after shows no new finding (`process/verification/outputs/T-027/revise-gate-compare.txt`).

## 2026-12-01 — correction (run T-027-builder-6, after R-T-027-1)

D-2: `TraceDepthFacts` also carries `testFiles` (one read outcome per test path, keyed by `repoPath`) and `llrRecords`
(every LLR file read); `core/trace` chooses the members and reads `Tests` itself. D-5: the gate's B/A branch takes every
finding from `depthFindings`; `traceLinks` is called on the C path only, so `depthTraceOf` and the B/A file never
build a regular expression from an id. `repoPath` uses `foldPath` of `core/depgraph`.

## 2026-12-01 — correction (run T-027-builder-7, after R-T-027-2)

D-2: `gatherTraceDepth` takes the task record's text and reads the listed paths through `testsListedAtDepth`
(`core/trace`, the one B/A rule for `Tests`) before opening a file; a path that `insideRepository` refuses is recorded
unread, never passed to `readInside`. D-5: `depthLevelOf` (`core/gate`, `Level` read as `evaluateGate` reads it) tells
`tools/gate` whether the trace is the B/A one; then `traceFacts` does not read the `Tests` texts (`GateFacts.tests` is
empty at B and A, where only the C path would use it), and `traceFileOf` uses the same function.
