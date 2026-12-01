Task: T-035

# DDD-004 — the reviewer's diff in `Files`: how the tracked changes are selected, and the tests it changes

Implements LLR-046 (verified: `process/verification/reviews/V-req-T-035-1.md`) with its dated correction of
2026-12-01 (P-1). This note settles only what the rule leaves open: how the tracked half is selected so that it obeys
the one scope rule, where that code lives, the exact words, and the existing tests whose expectations change. Evidence
for the call sites and for git's behaviour: `process/verification/outputs/T-035/design-probe.txt` (§ numbers below).

## Consumers

- `orient --role reviewer` (and every pack that names `diff`: only the reviewer's row in `packs.md`). `run-role`
  delivers that pack to a headless reviewer; the pack line is the `path` column of the run record's accounting.
- Tests that read the selector's words: `src/tools/orientation.test.ts` and `src/tools/start-commit.test.ts` (§3). No
  other source file reads them (§3); `impact`, the gate and the lexmap reader have their own diffs and do not change.
- A person or a reviewer reading `packs.md` (both copies).

## Ownership and flow

```
orient (tools/orient.ts, case 'diff')
  ├─ basis: resolveStartCommit (tools/candidate)                       unchanged (LLR-016, LLR-015)
  ├─ scope: headerList(task.md, 'Files')                               unchanged reading
  ├─ tracked, scope non-empty:
  │    1. git diff --name-only -z --no-renames <basis> -- . <today's exclusions>   (names only)
  │    2. keep the names for which inFilesScope(name, scope) holds      (core/candidate: the one rule)
  │    3. none kept → no second call; else git diff <basis> -- :(literal)<name> …  (the text)
  ├─ tracked, scope empty: today's call, unchanged, plus the notice
  └─ untracked: today's listing, filtered by inFilesScope (scope non-empty) — the inline copy goes
```

## Decisions

Decision D-1: the tracked half is selected by listing the changed names with git and keeping those that
`inFilesScope` accepts; only the kept names reach git, each as a `:(literal)` pathspec.
- Options: (a) names first, then `inFilesScope`, then the text of the kept names; (b) give git the `Files` paths as
  `:(literal)` pathspecs; (c) give git the `Files` paths as plain pathspecs.
- Recommendation (a). It is the only option in which the candidate, the untracked half and the tracked half are
  decided by the same function, as LLR-046 requires ("the one rule the candidate uses").
- Rejected (b): a `Files` path outside the repository makes git exit 128 ("is outside repository", §5) and the whole
  diff would be lost, where LLR-046 says such a path "selects nothing; it is not an error". An absolute path inside
  the repository would also match in git and not in `inFilesScope`: two rules. Rejected (c): git reads a plain
  pathspec as a glob, so `src/*.ts` selects `src/a.ts` (§5), where LLR-046 says a `Files` path is literal.
- Consequence recorded: with no name kept, the second call is not made. `git diff <basis> --` with no pathspec gives
  the whole tree (§5); an empty selection must never reach git as an empty list.
- No abstraction is introduced: one private function in `tools/orient`, one caller.

Decision D-2: the untracked filter uses `inFilesScope` too, and its inline copy is removed.
- Options: (a) import `inFilesScope` from `core/candidate` and use it in both halves; (b) leave the inline copy.
- Recommendation (a). The inline expression is the same rule written twice (§4: `p === s || p.startsWith(s/)` against
  `path === dir || path.startsWith(dir/)`); one function keeps the halves from drifting apart. `tools/orient` already
  imports from `tools/candidate`; importing from `core/candidate` adds an edge from `src/tools` to `src/core`, which
  exists (`core/layout`, `core/packs`, `core/record` …): the module graph does not change.
- Rejected (b): LLR-046 says "one scope for both halves"; two copies are two places to change.

Decision D-3: the existing tests that LLR-046 changes are corrected in `src/tools/start-commit.test.ts`, which the
task record must then name in `Files` (finding F-036).
- The facts: the LLR-016 tests are in `start-commit.test.ts`, not in `orientation.test.ts` as LLR-046 P-1 said
  (§1). Their fixture task has `Files: src/` (line 70). Three expectations follow LLR-016's words or a change outside
  `Files`, and fail under LLR-046:
  - line 139 `the working tree equals HEAD — no candidate`: the scoped note is now `no change in the task's Files
    since HEAD — no candidate`;
  - line 143 `d.text` contains `lib/a.ts`: `lib/` is outside `Files: src/`, so the edit is no longer in the diff;
  - line 150 `the working tree equals the start commit <c0> — no candidate`: now `no change in the task's Files since
    the start commit <c0> — no candidate`.
  The lines that test the basis (`git diff <c0> (the task's start commit)`, `git diff HEAD (no start commit recorded;
  against HEAD)`, the unreadable values, the blank-line notice) keep passing with the words of D-4.
- Options: (a) add `src/tools/start-commit.test.ts` to `Files` and change the three expectations, keeping each test's
  purpose (line 140–144: the uncommitted edit is written under `src/` and is in the diff, `lib/a.ts` is asserted
  absent, the committed edit is still absent); (b) give the old empty-diff words to the scoped case as well, so that
  lines 139 and 150 pass; (c) change nothing and let the three fail.
- Recommendation (a). Every changed expectation is explained by LLR-046 (scope and note), and the test keeps checking
  the basis rules of LLR-016.
- Rejected (b): it contradicts LLR-046's note, and line 143 still fails, because a change outside `Files` leaves the
  diff. Rejected (c): a failing required suite blocks completion.

Decision D-4: the words. The basis part of the pack line stays as it is, so readers of today's words keep matching.
- Scoped pack line: `(git diff <c> (the task's start commit) in the task's Files + untracked in Files; session
  summaries, task status files and local state excluded)`, and with no start commit `(git diff HEAD (no start commit
  recorded; against HEAD) in the task's Files + untracked in Files; …)`.
- Unscoped pack line: today's words, unchanged.
- Unscoped notice (a `missing` entry of the selector, as the blank-start-commit notice is):
  `task.md gives no path in Files: the diff holds the whole repository's changes since <the start commit <id> | HEAD>`.
- Scoped empty diff (a `missing` entry, no file): `no change in the task's Files since <the start commit <id> | HEAD> —
  no candidate`. Unscoped empty diff: today's note.
- Recommendation: these words; there is no alternative worth a line. A `missing` entry for the unscoped notice is the
  existing channel for notices (`run-role` passes it to the role, ledger T-008 revise round).

## Details recorded, not decisions

- The name listing uses `-z` and `core.quotePath=false`, so a name with spaces or non-ASCII letters is compared as
  written. `--no-renames` in the listing makes a rename two names (the old path deleted, the new one added), so each
  side is judged by the scope on its own. The text call keeps git's rename detection: a rename with both sides in
  `Files` reads as a rename, one with a side outside reads as an addition or a deletion.
- The exclusions (session summaries, `.local`, every `status.md`) stay on the listing call, so an excluded name is
  never kept (LLR-046 P-2; oracle `Files: process/output/tasks/T-1/`).
- `Files: .` selects nothing, by `inFilesScope`, exactly as it selects nothing for the candidate; the scoped empty
  note then says so. Not changed here: it is the candidate's rule.
- A very wide scope with very many changed names can exceed the command-line limit; git then fails and the existing
  `git diff failed: …` note says it. Such a diff would be larger than a provider accepts in any case.

## State and failure cases

| Case | Result |
|---|---|
| `Start commit` unreadable | unchanged: no diff, LLR-016's note; git is not called with the value |
| blank `Start commit` | unchanged: the `BLANK_START_COMMIT` notice; basis `HEAD`; scoped as any other |
| `Files` absent, unreadable or `none` | today's diff, plus the unscoped notice (D-4) |
| a `Files` path no changed name lies at or below | contributes nothing; no error |
| `Files` paths, none of them changed | scoped empty note (D-4); no second git call (D-1) |
| either git call fails | the existing `git diff failed: <first line>` note; no file |

## Preservation

- LLR-016 basis rules: the start-commit tests in `start-commit.test.ts` (with the three expectations of D-3 changed,
  each for LLR-046), unchanged otherwise.
- The exclusions: `orientation.test.ts` line 95–102 (a changed session summary, tracked or untracked, is not in the
  diff) passes unchanged; its fixture has `Files: src/orders.ts` and the expected edit is in it (§2).
- The candidate, `impact`, the gate: not touched (`core/candidate` is imported, not changed).

## Must not change

`process/input/`. Also, by this note: `src/core/candidate.ts` (imported only).

## Verification

The oracles of LLR-046, in `src/tools/orientation.test.ts` (new cases); the three changed expectations in
`src/tools/start-commit.test.ts` (once F-036 is decided); the whole suite (`npm test`), `npm run build`; the packs
inspection; the live `orient --role reviewer --task T-024` with its size, stored under
`process/verification/outputs/T-035/`.

## 2026-12-01 — entry (T-035 implement, run T-035-builder-3): D-2 as corrected by C-T-035-1 and B-T-035-1

Decision D-2' (replaces D-2): the untracked half uses `inFilesScope` for the scope, and its inline copy is gone. It also
leaves out every task's `status.md`, in scoped mode and in fallback mode. The path test is `TASK_STATUS_FILE` in
`tools/orient`. It is built from `TASKS_DIR`, beside the tracked half's `:(exclude,glob)<TASKS_DIR>/*/status.md`, so
the two halves leave out the same set: one path segment between `tasks/` and `/status.md`. `core/layout` does not
change.

Replaced: the claim under "Details recorded, not decisions" that "The exclusions … stay on the listing call, so an
excluded name is never kept". That holds for the tracked half only. The untracked half never passes through the
listing call; `TASK_STATUS_FILE` and `REVIEWER_EXCLUDED` exclude its files.

Added to "State and failure cases":

| Case | Result |
|---|---|
| an untracked task `status.md` under `Files` | not in the diff; another untracked file under the same path is |
| an untracked task `status.md`, no path in `Files` | not in the diff (fallback) |

What was built, and where: `trackedDiffInFiles` (D-1), `gitDiff`, `TASK_STATUS_FILE`, all private in
`src/tools/orient.ts`; the `diff` case uses them with the words of D-4. The checks are in
`src/tools/orientation.test.ts` (describe "T-035: …") and in `src/tools/start-commit.test.ts` (D-3).
