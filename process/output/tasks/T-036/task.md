# T-036 — The reviewer's pack names the diff; it does not carry its text

HLR: HLR-000
Depends on: T-035
Files: src/tools/orient.ts src/tools/orientation.test.ts src/tools/start-commit.test.ts src/tools/run-role.test.ts process/prompts/packs.md template/process/prompts/packs.md process/prompts/roles/reviewer.md template/process/prompts/roles/reviewer.md
Must not change: process/input/
Tests: src/tools/orientation.test.ts src/tools/start-commit.test.ts src/tools/run-role.test.ts

The owner's words: `process/input/human-2026-12-01-18-27.txt`. Today the `diff` item of a pack is the text of the diff (after T-035,
the changes in the task's `Files`); for T-024 that is about 240,000 of the pack's 419,000 characters. Wanted: the
item is short — the start commit, the task's `Files`, and the exact commands that give the tracked changes and the
untracked files in scope — and the role that receives it runs them. The reviewer prompt says so in one or two lines.
Nothing else leaves the pack. Exit: a test that the item holds the commands and no diff text; the size of T-024's
reviewer pack before and after, stored.

2026-12-01, the manager: F-037 — `src/tools/run-role.test.ts` holds a test the change affects; it is added to `Files`.

## 2026-12-01 — the manager: disposition of V-req-T-036-1

One finding: P-1 promises that the commands show exactly the paths the earlier selector kept, "and no others", and
the same requirement admits three spellings (`./`, `//`, a case mismatch on a case-insensitive file system) where
git selects differently. Disposition: the promise is removed, not the difference. What is asked is that the reviewer
reads the change with git and not from the pack. P-1 becomes: the commands show the changes under the task's `Files`,
with the paths given to git as written and the same exclusions as today; what git selects for an unusual spelling of
a path is what the reviewer sees. No oracle is added for the three spellings. Requirements scope frozen: the next
verification confirms this and gives its result.

2026-12-01, the manager: the design after challenge and rebuttal — C-T-036-1 agrees with D-1, D-3, D-5 and challenges D-2, D-4, D-6; B-T-036-1 concedes all three with corrected options: a `Files` path is left out of the commands, with a notice, when it is absolute or its first component is `..` (tested on the spelling); the two tests keep a scope that includes what they check; the words say "the basis named in the item". The builder implements DDD-005 with these and appends them as a dated entry. Design approval is not asked now (DEC-012).
