# HLR-020 — The toolset: TypeScript, deterministic, tested

The requirement. All tools are written in TypeScript on Node 20 or later, including the dependency mapper. The
tools are deterministic and make no model calls. Each tool has unit tests.

The tools are `orient`, `depgraph`, `lexmap`, `level`, `impact`, `trace`, `independence`, `config-parity`, `gate`,
`run-role`, `clean`, `view`, `init` and `doctor`. What each one does belongs to the requirement of its concern;
this requirement is only how they are made. `view` is the read-only viewer, carried over from agent-manager; it
ships in version one.

That each tool follows the format rules is HLR-005.

## Acceptance

Each of the named tools exists as a command, is TypeScript, and runs on Node 20. The unit tests of every tool run
and pass. `view` changes no file.

## Sources

HLR-000 §5 (`tools/`: deterministic, tested, no model calls); §12 (the first paragraph; the list of tools; `view`);
§13 item 2; §16 (all tooling, including the dependency mapper, is TypeScript, F-006; the viewer ships in version
one). `human-2026-11-29-21-08.txt` (F006).
