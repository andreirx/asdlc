# T-036 — The reviewer's pack names the diff; it does not carry its text

HLR: HLR-000
Depends on: T-035
Files: src/tools/orient.ts src/tools/orientation.test.ts src/tools/start-commit.test.ts src/tools/run-role.test.ts process/prompts/packs.md template/process/prompts/packs.md process/prompts/roles/reviewer.md template/process/prompts/roles/reviewer.md
Must not change: process/input/

The owner's words: `process/input/human-2026-12-01-18-27.txt`. Today the `diff` item of a pack is the text of the diff (after T-035,
the changes in the task's `Files`); for T-024 that is about 240,000 of the pack's 419,000 characters. Wanted: the
item is short — the start commit, the task's `Files`, and the exact commands that give the tracked changes and the
untracked files in scope — and the role that receives it runs them. The reviewer prompt says so in one or two lines.
Nothing else leaves the pack. Exit: a test that the item holds the commands and no diff text; the size of T-024's
reviewer pack before and after, stored.

2026-12-01, the manager: F-037 — `src/tools/run-role.test.ts` holds a test the change affects; it is added to `Files`.
