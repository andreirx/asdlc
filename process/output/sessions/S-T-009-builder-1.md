Task: T-009

What was done: The builder read the run-role, lock, run record, activity log, CLI, provider adapters, and related requirements and process records. The builder stored evidence about the current timeout and stop behavior in `process/verification/outputs/T-009/specify-time-limit-sites.txt`. The builder wrote LLR-022, LLR-023, and LLR-024; finding F-022; and `process/output/tasks/T-009/build-progress.md`. The builder committed these files and the evidence as `100a4d4` on `main`, not pushed. No code was changed.

Checks the role says it ran:
- Inspected timeout and kill sites with `grep`; results are in `process/verification/outputs/T-009/specify-time-limit-sites.txt`.
- Searched for `provider.run` callers; the builder reports `src/tools/run-role.ts:296` as the only caller outside tests. The builder names `build-progress.md` as evidence.
- Searched for a stall watchdog test; the builder reports none exists. The builder names `build-progress.md` as evidence.
- Did not run `npm test` because no code changed.

Open items and DECISION_REQUIRED blocks, quoted:

> DECISION_REQUIRED (manager)  
> D-1 (LLR-022): the "120 min for tasks with long proofs (state it in the task record)" value. No task.md key says this today.  
> 1. Read only the first value; the notice quotes the owner's whole sentence so a session can let a long-proof run go on. (recommended)  
> 2. Add a new task.md key, e.g. `Time limit: long`.  
> 3. Search task.md for the words "long proof". (rejected as fragile)  
>
> D-2 (LLR-023): how an adapter is told there is no deadline.  
> 1. An absent `timeout` means no deadline; remove the adapters' 5-min default. (recommended)  
> 2. Pass a very large timeout. (rejected: Node timers fire at once above 2^31-1 ms)  
> 3. Keep a larger hard ceiling. (rejected: the owner asked for no kill)  
>
> D-3 (LLR-024): how run-role asks an adapter to stop a run.  
> 1. Add an optional `AbortSignal` `stop` field to the request; the adapter runs its existing SIGTERM→SIGKILL sequence and returns `cancelled`. (recommended)  
> 2. Adapters write the provider pid; `stop` kills it directly. (rejected: the record would read `failed`, and the pid file is more state to keep right)  
> 3. No command; the session uses ps and kill. (rejected: the task asks for a command)

The builder also states that implementation waits for review, and that session summary and `status.md`/`runs/` changes are left to the manager.

Claims a reviewer should verify: The builder reports the named `provider.run` caller and absence of a stall watchdog test, with `build-progress.md` as evidence.
