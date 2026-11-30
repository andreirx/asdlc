# HLR-020 — How the tools are made: TypeScript, deterministic, tested

The requirement. Every tool of the process is written in TypeScript on Node 20 or later, including the dependency
mapper. The tools are deterministic and make no model calls. Each tool has unit tests.

This requirement is only how tools are made. Which tools there are, and what each one does, is for the requirement
that asks for the tool.

## Acceptance

Each tool that the adopted requirements ask for is TypeScript and runs on Node 20, and its unit tests run and pass.

## Sources

HLR-000 §5 (`tools/`: deterministic, tested, no model calls); §12 (the first paragraph); §13 item 2 (the tools,
with tests); §16 (all tooling, including the dependency mapper, is TypeScript, F-006). `human-2026-11-29-21-08.txt`
(F006).
