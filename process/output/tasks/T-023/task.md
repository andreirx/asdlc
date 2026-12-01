# T-023 — depgraph: module dependencies and reach

HLR: HLR-000
Depends on: T-005
Files: src/ package.json package-lock.json
Must not change: process/input/
Tests: src/core/depgraph.test.ts src/tools/depgraph.test.ts src/tools/orientation.test.ts src/tools/run-role.test.ts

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

## 2026-12-01 — the manager: the design after challenge and rebuttal

C-T-023-1 agrees with D-2, D-3, D-4 and challenges one point of D-1; B-T-023-1 concedes it and states the corrected
option: a specifier is literal only when it is a plain string literal, in all five positions; every other form is
reported with file and line and counts as incomplete. The builder implements DDD-001 with that correction, and
appends it to DDD-001 as a dated entry. The human approval of the design is not asked now (DEC-012); it is in the
list for the end of the bootstrap.

## 2026-12-01 — the manager: disposition of R-T-023-1

Six required changes, each reproduced or shown in the source by the reviewer, each inside LLR-031 to LLR-035 or the
existing restart rule (LLR-008). All six are taken whole: (1) no read of a file whose target is outside the
repository; (2) a root that is not the repository root is reported, not graphed; (3) `../pkg/` resolves to the
directory, and `--around` normalizes its paths; (4) the count labeled "read" is the files read; (5) the restart
exception for the dependency slice is for the builder only and the notice says what was compared; (6) the scope text
and the path messages are also on the early returns. First cycle. Nothing beyond these six.

## 2026-12-01 — the manager: disposition of R-T-023-2

Changes 3 to 6 of R-T-023-1 are confirmed closed. Two corrections remain, both in the path checks added for changes
1 and 2, both taken: (1) a directory named `..shared` is inside the repository — only `..` as a path component is
outside; (2) only git's line end is removed from the root path, and a root that cannot be resolved is reported as
that, not as a git failure. Second cycle. The scope is now frozen: the next review confirms these two and gives its
result; a new point of another class becomes a finding with its own task, not another round.
