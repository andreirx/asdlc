Task: T-025

What was done: The builder implemented the impact-set command, reviewer-pack delivery, and gate check. It recorded the implementation details, test report, finding F-033, and source ledger entry. It committed code as `8ac7bf3` and records as `e475bfc`.

Checks the builder says it ran:
- `npm test`: 32 suites and 397 tests passed, exit 0. Evidence: `process/verification/outputs/T-025/npm-test.txt`.
- `npm run typecheck`: exit 0. Evidence: `process/verification/outputs/T-025/typecheck.txt`.
- Live impact command, twice in a temporary clone: exit 0, 41 items, same output bytes. Evidence: `process/verification/outputs/T-025/live-impact.txt`.
- Impact reach compared with `depgraph`, including tests reached through import chains. Evidence: `process/verification/outputs/T-025/live-impact-reach.txt`.
- Reviewer dry run and `orient` delivery. Evidence: `process/verification/outputs/T-025/live-pack.txt`.
- Gate checks for T-023, T-025, and T-014. Evidence: `process/verification/outputs/T-025/live-gate.txt`.
- Gate check on the builder’s test report; no evidence path was named.
- The no-`--task` usage case was not run separately.

Open item, quoted from the builder’s report:

> DECISION_REQUIRED (F-033, C-T-025-1 CH-2)  
> Should the hints index leave out process/output/tasks/*/runs/ and process/output/tasks/*/status.md?  
> Option 1 (recommended): yes. This is a dated correction to LLR-043, one more pattern in HINTS_INDEX_EXCLUDED in src/tools/impact.ts, and one test.  
> Option 2: keep the index as it is, and correct LLR-044's oracle to say that a repeat after a completed review can launch again.

Claim for reviewer verification: the builder says the gate check on its own test report passed, but gives no evidence path.
