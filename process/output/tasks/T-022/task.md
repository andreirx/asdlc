# T-022 — The template's AGENTS.md does not send a target repository to an npm script it does not have

HLR: HLR-000
Depends on: T-014
Files: template/AGENTS.md template/process/tools/README.md process/tools/README.md
Must not change: process/input/

Finding F-025. `template/AGENTS.md` says "in this repository: `npm run asdlc -- orient …`"; `init` copies it into
every target, and a target has no such script. Wanted: the template copy does not make that statement; asdlc's own
`AGENTS.md` keeps it. Exit: the text of a freshly installed target names no command that does not exist there.

2026-12-01, the manager: F-028 is the same case in `template/process/tools/README.md` line 17 (the four carried tools,
`npm run <name> --`). It is added to this task with F-028's proposed wording; the installed copy
`process/tools/README.md` gets the same line when the two files are the same today. Nothing else in that file.
