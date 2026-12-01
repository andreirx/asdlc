# T-023 — depgraph: module dependencies and reach

HLR: HLR-000
Depends on: T-005
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §12: `depgraph` gives the module dependencies of a repository and each module's reach to the whole system, in TypeScript, as facts. Exit: `asdlc depgraph` on this repository lists the modules of `src/`, what each depends on and what each reaches; unit tests.
