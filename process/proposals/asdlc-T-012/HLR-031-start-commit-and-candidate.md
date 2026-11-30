# HLR-031 — A task's start commit and its candidate

The requirement. A task has a start commit. The reviewer's diff and the baseline of the task's candidate start at
that commit.

The candidate of a task is the one that its newest builder run recorded.

A `Start commit` line that is present but has no value is not required to be treated as unreadable. The tools warn
when they meet one, so that a blank line does not become a loophole.

## Acceptance

The diff that a reviewer of a task is given starts at the task's start commit. The candidate that the tools state
for a task is the one in the record of its newest builder run. A tool that meets a `Start commit` line with no
value says so in its output.

## Sources

Decision `DEC-001` (a task's start commit for the reviewer's diff and the candidate baseline).
`human-2026-11-30-17-48.txt` (take the task identity from the newest builder run record) and decision `DEC-003` (a
task's candidate is the one its newest builder run recorded). `human-2026-11-30-17-39.txt` (not required, but do
warn about it so it does not become a loophole); that the subject is a `Start commit` line with an empty value is
from the record the owner answered, review R-T-007-1 and the T-007 task record.
