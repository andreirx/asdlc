# process/tools

The tools are the `asdlc` command (TypeScript, Node 20+, unit-tested, no model calls; plain-text output; never a
failure for a format problem — PROCESS.md §2). In a target repository `asdlc` is installed once: in the asdlc
checkout, `npm install`, then `npm run build` (it writes `dist/`, which the installed command runs and which is not
in git), then `npm install -g .`; after a change to the asdlc source, `npm run build` again. Without the install it
runs as `npx tsx <asdlc>/src/cli/asdlc.ts`; in the asdlc repository itself it is `npm run asdlc --`. The tool code
lives in one place, not copied per target: a copy per target drifts, and
`process/VERSION` already pins the template version and prompt digests that `doctor` checks.

| Tool | Status |
|---|---|
| `init <target>`, `doctor [<target>]`, `orient --role --task [--purpose] [--content]` | T-002 |
| `run-role`, `lock` | T-003 |
| `gate`, `trace` (level C) | T-004 |
| `depgraph`, `level`, `impact`, `independence`, `config-parity`, `clean`, `view` integration | T-006 |
| `lexmap`, `lexmap-eval`, `transcript`, `view` | carried from agent-manager; run in the asdlc checkout as `npm run <name> --` |
