# T-022 — The template's AGENTS.md does not send a target repository to an npm script it does not have

HLR: HLR-000
Depends on: T-014
Files: template/AGENTS.md
Must not change: process/input/

Finding F-025. `template/AGENTS.md` says "in this repository: `npm run asdlc -- orient …`"; `init` copies it into
every target, and a target has no such script. Wanted: the template copy does not make that statement; asdlc's own
`AGENTS.md` keeps it. Exit: the text of a freshly installed target names no command that does not exist there.
