# HLR-020 — How the tools are made: TypeScript, deterministic, tested

The requirement. All tools are written in TypeScript on Node 20 or later, including the dependency mapper. The
tools are deterministic and make no model calls. Each tool has unit tests.

The tools are `orient`, `depgraph`, `lexmap`, `level`, `impact`, `trace`, `independence`, `config-parity`, `gate`,
`run-role`, `clean`, `view`, `init` and `doctor`. What each one does belongs to the requirement of its concern;
this requirement is only how they are made.

## Acceptance

Each of the named tools exists as a command, is TypeScript, and runs on Node 20. The unit tests of every tool run
and pass.

## Sources

HLR-000 §5 (`tools/`: deterministic, tested, no model calls); §12 (the first paragraph; the list of tools); §13 item
2 (the tools, with tests); §16 (all tooling, including the dependency mapper, is TypeScript, F-006).
`human-2026-11-29-21-08.txt` (F006).
