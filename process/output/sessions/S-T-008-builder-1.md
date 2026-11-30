Task: T-008

What was done: The builder read the gate and orientation selectors, then wrote `process/output/llr/LLR-020.md` and `process/output/llr/LLR-021.md`. The builder committed them as `d3bd46b` and reported that no code or tests were added.

Checks the role says it ran: No tests were run. The builder reports source inspection of `src/core/gate.ts:384–388`, `src/tools/orient.ts:78–86` and selector cases, and `src/tools/run-role.ts:234`. It also reports that `process/prompts/packs.md` matches the template copy and that current LLRs, design notes, session summaries, findings, and decisions contain the stated keys. No evidence path was named for these checks.

Open items and stop conditions, quoted:

> DECISION_REQUIRED  
> Question: should T-008 also change what `run-role` gives a headless role?  
> Evidence: `run-role` gives a role only the pack's files (src/tools/run-role.ts:234). It does not give the "Not resolved" lists, and system.md tells the role not to read again what it was given. So a builder or reviewer launched by `run-role` would never see the lines LLR-021 adds; only a session that runs `asdlc orient` itself would. F-017's problem ("the pack does not show the gap") would stay for every role `run-role` launches.  
> Options:  
> 1. No change: LLR-021 covers `orient`'s printed output only.  
> 2. (Recommended) `run-role` adds orient's "Not resolved" list to the task context it gives the role. This is one rule and reuses the printed section. Every role then also sees lines it does not see today (for example "depslice: tools/depgraph not built yet"). The context accounting and the "nothing has changed" check stay the same.  
> 3. `run-role` adds only the new lines; `Orientation.missing` then needs a type field to tell them apart.  
> Authority: the manager. `run-role` is within the task's Files (src/); task.md item 2 asks only for the "Not resolved" report. The options are written in LLR-021, section "Open point".

Claims a reviewer should verify: The builder says the new LLRs were committed, but also says `status.md` and `runs/` were written by `run-role` and not committed. The source-inspection and repository-content checks have no named evidence files.
