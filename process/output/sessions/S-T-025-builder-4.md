Task: T-025

Run `T-025-builder-4` wrote the design note `process/output/design/DDD-002-impact.md` and committed it as `599e72b`. No code changed.

Checks the run says it executed:
- Inspected relevant call sites, imports, and `run-role` ordering. Results are in `process/verification/outputs/T-025/design-probe.txt` (nine sections).
- `npm test` and `npm run typecheck` were not run because no code changed.

Open item, quoted:
> DECISION_REQUIRED  
> D-2 adds a dependency from src/tools to src/adapters/lexmap (tools/impact imports the lexmap reader).  
> Options: (a) import it directly — recommended; no cycle, and tools already imports adapters/activity;  
> (b) have cli pass a hints function into impact and run-role — an extra interface with one implementation;  
> (c) copy the lexmap reading into tools — two copies would drift apart.  
> Your approval at the level-B design gate settles it.

Claims a reviewer should verify: the run says it committed `DDD-002-impact.md`, `design-probe.txt`, and an update to `process/output/tasks/T-025/build-progress.md`; it reports commit `599e72b`.
