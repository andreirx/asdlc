Task: T-036

# DDD-005 — the reviewer's `diff` item as commands: where the text is built, the digest, the quoting, the tests

Implements LLR-047 with its dated correction (verified: `process/verification/reviews/V-req-T-036-2.md`). This note
settles only what the rule leaves open: where the item is built, the outside-the-repository test, the quoting, how the
tests read the change through the commands, the notice's place, and the exact words of the two prompts. Evidence:
`process/verification/outputs/T-036/design-probe.txt` (the planned lines run in `sh` on LLR-046's fixture) and
`specify-baseline.txt` (§ numbers below).

## Consumers

- `orient --role reviewer`: only the reviewer's row in `packs.md` names `diff` (§5). `run-role` delivers the pack to
  a headless reviewer and keeps the item's `path` and sha256 in the run record's accounting.
- `run-role`'s "same request" comparison (`accountingInputs`, `core/run-record`; `src/tools/run-role.ts` line 245).
  It reads the accounting row of the item. It does not change, and the item's digest line keeps the row's sha256
  moving with the change (LLR-047 P-3).
- Tests that read the item: `src/tools/orientation.test.ts`, `src/tools/start-commit.test.ts`,
  `src/tools/run-role.test.ts` line 252 (§6). No other source file reads the item's text or path.
- A reviewer, or a person, reading `packs.md` and `reviewer.md` (both copies of each).

## Ownership and flow

```
orient (tools/orient.ts, case 'diff')
  ├─ basis, scope, unreadable / blank / no-Files notices          unchanged (LLR-016, LLR-046)
  ├─ change text, as today (never delivered):
  │    tracked = scoped ? trackedDiffInFiles(…) : gitDiff(… '.' + exclusions)       unchanged
  │    untracked = ls-files --others, filtered as today, each "--- untracked <p>\n<body>"   unchanged
  ├─ text.trim() === ''  → no item, the empty note                 unchanged
  └─ else → one item:
       path  = the new pack line (LLR-047)
       text  = diffCommandsText(basis, scope, sha256(text))       new, local to orient.ts
       notice "Files path <p> lies outside the repository: left out of the commands", one per such path
```

The change of `orient.ts` is the last branch only. The code that selects and reads the change stays as T-035 left it.
It now feeds the digest and the empty decision instead of the item's body.

## Decisions

Decision D-1: the item's text is built by one local, unexported function in `src/tools/orient.ts`,
`diffCommandsText(basis, scope, digest)`. Its result is the item text that LLR-047 gives, line for line.
- Options: (a) a local function in `orient.ts`; (b) a pure function in `core/candidate` beside `inFilesScope`;
  (c) inline in the `case 'diff'` branch.
- Recommendation (a). It has one caller. The text is `orient`'s output format, not a policy that another tool reads.
  The tests reach it through `orient()`, as they reach every selector.
- Rejected (b): `core/candidate.ts` is not in `Files`, and no second caller exists. Rejected (c): the branch already
  holds the selection. Mixing the item's format into it makes both harder to read.

Decision D-2: a `Files` path lies outside the repository when `inside(resolve(root), resolve(root, path))` from
`tools/depgraph` is false.
- Options: (a) reuse `inside` (by components: absolute, `..` or `../…` after `relative`); (b) `orient`'s own
  `within`; (c) a new regex on the path text.
- Recommendation (a). `orient.ts` already imports `tools/depgraph` (`depgraphAround`), so no new dependency edge is
  made. It is the rule the ledger names as correct (T-023 round 2): `..shared/x` is inside.
- Rejected (b): `within` tests the text prefix `..` and refuses `..shared/x`. It also refuses the root itself, so
  `Files: .` would be called outside. Rejected (c): a third rule for one question.
- `resolve(root, …)` is lexical. A `Files` path through a symbolic link that leaves the repository is passed to git,
  and git reports it. Not handled (system.md §7: the reviewer sees git's message).

Decision D-3: every pathspec word is single-quoted, always. A `'` inside is written `'\''`. The basis (40 hex digits
or `HEAD`) and the command words are not quoted.
- Options: (a) quote every pathspec; (b) quote only words that hold a shell-special character.
- Recommendation (a). `:(literal)` holds `(` and `)`, which are special to every shell, so every pathspec needs quotes
  anyway. One rule gives one form. The probe ran these lines in `sh` with `src/it's.ts` and `src/*.ts`: exit 0, and
  the expected paths (`design-probe.txt`, "quoting" and "literal").
- Rejected (b): more code for the same lines.

Decision D-4: the tests read the change the way a reviewer does. The two helpers that today return the item's text
(`diffOf` in `orientation.test.ts`, `reviewerDiff` in `start-commit.test.ts`) return instead:
- `item`: the item's text;
- `text`: what the item's two command lines print when run with `sh -c` in the fixture, plus each listed untracked
  file as `--- untracked <path>` and its body, read by the test.
- Options: (a) change the two helpers, and keep LLR-046's assertions on `text` as they are; (b) rewrite every assertion
  against the parsed command output; (c) assert only on the command lines' words.
- Recommendation (a). LLR-046's oracle (the edit markers present or absent per `Files` form) then runs unchanged
  through the commands, which is LLR-047's first oracle. The new assertions are on `item`: it holds the two lines and
  none of the markers, and no `diff --git` line.
- Rejected (b): the same facts with more changed lines, and old and new assertions are harder to compare in review.
  Rejected (c): it would not show that the commands give the change (P-1).
- The helper finds each line as the item's line that starts with `git -c core.quotePath=false diff ` or
  `git -c core.quotePath=false ls-files `. It is a copy of about six lines in each of the two files.
  `tools/test-fixtures.ts` would be the shared place, but it is not in `Files`.

Decision D-5: the notice for a `Files` path outside the repository is given only when the item is delivered.
- Options: (a) only with the item (the path was left out of printed commands); (b) whenever `Files` holds such a
  path.
- Recommendation (a). LLR-047 says the notice names a path "left out of the commands". With no item there are no
  commands. The existing test "Files paths that no change lies under select nothing" (`orientation.test.ts` line 305,
  `Files: docs/y.md src/*.ts ../outside /abs/path`, empty change) keeps its one note.
- Rejected (b): a note on an empty change about commands that were not printed.

Decision D-6: the words.
- `packs.md` row (both copies, one text):
  `| \`diff\` | not the change itself: the basis (the task's \`Start commit\`, \`HEAD\` when \`status.md\` has none), the
  task's \`Files\`, a digest of the change, and two commands the role runs at the repository root — the tracked
  changes since the basis, committed or not, and the untracked files, of the paths in \`task.md\`'s \`Files\`; when
  \`Files\` gives no path, of the whole repository, and the pack says so. Session summaries, \`process/.local/\` and
  every task's \`status.md\` are left out |` (one table row, on one line).
- `reviewer.md` (both copies, one text), two lines changed:
  - In the first paragraph, "Your pack is the diff, the linked requirements, …" becomes "Your pack names the diff
    and holds the linked requirements, …".
  - The first bullet of "What to inspect" becomes: "Run the two commands of your pack's `diff` item at the repository
    root first: they print the task's change since its start commit, and the untracked files in scope, which you
    read. Then `git status` and `git log` from that commit. Separate pre-existing edits from the builder's."
- Options: (a) these words; (b) a new section in `reviewer.md`. Recommendation (a): the task asks for one or two
  lines.

## Preservation

- LLR-047 P-1, P-4: by D-4, LLR-046's assertions and `orientation.test.ts` lines 95–102 (no session summary) run
  through the commands. The probe shows the planned lines give LLR-046's expected paths for `src/a.ts`, `src/`, no
  `Files`, `src/*.ts`, and `process/output/tasks/` (a task `status.md` is not shown). It also shows that an untracked
  session summary is not listed (`design-probe.txt`).
- P-2: the notices and the empty, unreadable and blank cases are produced by unchanged code (the flow above). Their
  assertions (`start-commit.test.ts` lines 139–140, 152–160, 266; `orientation.test.ts` lines 301, 309) do not change.
- P-3: `run-role.test.ts` lines 274–288 stay unchanged and must pass: the in-scope edit changes the digest, so the
  accounting row changes and the reviewer is launched. A new unit test in `orientation.test.ts` checks the row's
  sha256 directly. Two orients with no change between them give the same sha256. An in-scope edit between them gives
  another.

## Expectations that change, and why

| File, line | Today | After | Reason |
|---|---|---|---|
| `orientation.test.ts` 99 | `diff` = the item's text | `diff` = what the commands print (D-4 helper) | LLR-047: the item holds no change |
| `orientation.test.ts` 254–258 (`diffOf`) | returns the item's text | returns `item` and the commands' output `text` (D-4) | LLR-047 |
| `orientation.test.ts` 283, 300 | old pack line (`git diff <c0> (the task's start commit) …`) | the new pack line, scoped and unscoped | LLR-047, "The pack line" |
| `start-commit.test.ts` 55–59 (`reviewerDiff`) | returns the item's text | returns `item` and the commands' output (D-4) | LLR-047 |
| `start-commit.test.ts` 128, 144, 268 | path contains `git diff <c0> (the task's start commit)` / `git diff HEAD (no start commit recorded; against HEAD)` / `git diff HEAD` | path contains `since the start commit <c0>` / `since HEAD` | LLR-047, "The pack line" |
| `run-role.test.ts` 252 | stdin holds `+export function settleOrder() { return 2; }` | stdin holds the tracked command line and not that line of the change | LLR-047; F-037 |

Every other assertion in the three files stays as it is. New assertions: the item holds both command lines and none of
the edit markers, and no `diff --git` line (each `Files` form of the T-035 block); `Files: src/a.ts ../outside
/abs/path` with the change of `src/a.ts` gives one notice per outside path, and the commands exit 0; `src/it's.ts`
runs in `sh`; the P-3 sha256 test.

## Verification

The test phase is `npm test` and `npm run build` (as T-035). The live check is
`npm run -s asdlc -- orient --role reviewer --task T-024`, stored under `process/verification/outputs/T-036/`.
Before: 412,353 bytes, item 252,884 bytes (`specify-baseline.txt` §2). The item must be under 2,000 bytes after.
`diff` of the two copies of `packs.md` and of `reviewer.md` prints nothing.

## Not decided here

Nothing waits for a human. D-1 to D-6 stay inside `Files` and change no boundary, data shape or dependency edge.

## 2026-12-01 — correction (run T-036-builder-4, implement, after C-T-036-1 and B-T-036-1)

The decisions below are replaced as B-T-036-1 conceded them. The manager's entry in `task.md` (2026-12-01) adopts
them. They are implemented as written here.

- **D-2, replaced.** A `Files` path is left out of the commands, with the notice "Files path <p> lies outside the
  repository: left out of the commands", when it is absolute or its first component is `..`. The test is on the
  spelling, by components: `isAbsolute(p) || p === '..' || p.startsWith('../')` (`leftOutOfCommands`, local to
  `src/tools/orient.ts`). `inside(…resolve…)` is not used: it keeps `../asdlc/src/x`, and git then exits 128 on the
  whole command. `orient`'s `within` is not used either. `..shared/x` and `.` stay in the commands. One test: an absolute
  path inside the fixture repository is left out with a notice, and the commands still exit 0.
- **D-4, replaced in its preservation claim.** The helpers are as D-4 says. P-4 is tested where no `Files` path hides
  the excluded files: the no-`Files` cases of the T-035 block. They change a session summary that is tracked at `c0`,
  add an untracked session summary and an untracked file under `process/.local/`, and change the task's `status.md`
  (the `Start commit` line). None of their markers is in what the commands print, and every in-scope edit marker is.
  The test at `orientation.test.ts` lines 95–102 stays as it was, now read through the commands.
- **D-6, the reviewer bullet replaced.** "Run the two commands of your pack's `diff` item at the repository root first:
  they print the task's change since the basis the item names, and the untracked files in scope, which you read. Then
  `git status`, and `git log` from that basis. Separate pre-existing edits from the builder's." The first-paragraph
  change and the `packs.md` row are as D-6 says.

One expectation that the table "Expectations that change" did not list: `start-commit.test.ts`, the T-007 exit-criterion
test (lines 239–248 after the change). It expected the reviewer's context to hold the lines of the change after a
builder commit. It now expects the context to name the start commit (`Basis: <c0> (the task's start commit)`). It
expects no line of the change there, and it expects the item's commands, run in `sh`, to print both edits. That
keeps what the test checks: after a builder commit, the reviewer still gets the task's whole change from its start
commit. Reason: LLR-047.
