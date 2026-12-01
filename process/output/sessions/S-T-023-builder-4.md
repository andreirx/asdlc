Task: T-023

What was done: The builder wrote `process/output/design/DDD-001-depgraph.md` with consumers, ownership and flow, four decisions, the must-not-change list, and verification. The builder committed the design note and parser probe output as `13f8bde`. No product code changed.

Checks the builder says it ran: A TypeScript compiler API probe exited 0. Its output is `process/verification/outputs/T-023/design-probe.txt`. The builder says it found the listed import forms and line numbers, did not find import-like text in template plain text or JSDoc, did not miss imports after JSX text or a regex containing an apostrophe, and reported one syntax error while retaining both imports.

Not run: `npm test` and `npm run typecheck`; the builder says no source file changed.

Open item: The builder says D-1 needs `package.json` and `package-lock.json` added to the task's `Files`. The builder’s `DECISION_REQUIRED` block recommends adding them so `typescript` can move from `devDependencies` to `dependencies`. It says keeping the dependency as a devDependency would fail under `npm ci --omit=dev`; a hand-written scanner was rejected in the design note.

The builder reports that `process/output/tasks/T-023/runs/T-023-builder-4.md` is a pre-existing, untracked run record.
