# T-023 — depgraph: module dependencies and reach

HLR: HLR-000
Depends on: T-005
Files: src/ package.json package-lock.json
Must not change: process/input/

Cut from T-006. HLR-000 §12: `depgraph` gives the module dependencies of a repository and each module's reach to the whole system, in TypeScript, as facts. Exit: `asdlc depgraph` on this repository lists the modules of `src/`, what each depends on and what each reaches; unit tests.

## 2026-12-01 — the manager: disposition of F-029

1. Module rule: option (a), for now. `depgraph` names a module by the directory that holds the file (LLR-031), as
   the code's `@module` tags do. `orient`'s `moduleOf`, the ledger file names and the failure-modes file names stay
   as they are: there a module is the first path segment, that is a group of graph modules. Nothing is renamed, so
   the choice can be changed later without loss. The question is put to the owner; T-030 (failure modes) is where it
   matters, and it is settled before T-030 is designed.
2. The dependency slice is added to this task: `asdlc depgraph --around <path>…` prints the modules of the given
   paths and their direct dependents (`packs.md`, `depslice`), and `orient`'s `depslice` selector gives that to the
   builder's pack in place of the line "tools/depgraph not built yet". One more LLR, by the builder.

## 2026-12-01 — the manager: the design note's request (D-1)

Taken: `typescript` moves from `devDependencies` to `dependencies`, because `depgraph` loads it at run time.
`package.json` and `package-lock.json` are added to `Files` for that one change and nothing else in them. The package
is already installed and used by the build; no new package enters the repository. Told to the owner.
