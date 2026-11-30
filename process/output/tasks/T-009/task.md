# T-009 — The run time limit is a point to check progress, not a kill

HLR: HLR-000
Depends on: T-007
Files: src/
Must not change: process/input/
Tests: src/adapters/providers/stop.test.ts src/core/assignments.test.ts src/tools/run-role-time-limit.test.ts src/tools/stop.test.ts

The owner's words: `process/input/human-2026-11-30-17-44.txt`. Today `run-role` passes a fixed 20 minutes to the provider
adapter, and the adapter kills the provider's process group when that time passes; the "Timeouts" sentence of
`process/input/assignments.md` (30 min per run) is read by no tool. Wanted: `run-role` reads the time limit from
`assignments.md`; when a run passes it, the provider is not killed — the run record and `asdlc lock status` say in
plain words that the run is past its limit, since when, and what it did last (the newest lines of its activity), so
the coordinating session can look and decide: let it go on, or stop it. Stopping is the session's act, with a command
that says what it stops. Exit: a test with a fake provider that runs past a short limit ends as completed, and the
run record shows the notice. For the specify step to settle with the owner: the adapters also kill a provider that
printed nothing for 15 minutes (the stall watchdog); the same rule would make that a notice as well.

## 2026-11-30 — the owner's ruling on the stall watchdog (appended by the manager)

`process/input/human-2026-11-30-17-48.txt`: "keep the watchdog". The adapters' kill of a provider that printed nothing for 15
minutes stays as it is. T-009 changes only the run time limit: it becomes a point to check progress.

## 2026-11-30 — disposition by the manager after R-T-009-1 (appended)

R-T-009-1 (codex/gpt-6.2-astra): revise, six changes. The main exit criterion is met: a run past its limit goes on and
can end `completed`. By the scope rule (`process/prompts/system.md` §7; the owner's words
`human-2026-11-30-15-32.txt`), the revise round does these and no more:

1. Review item 1, whole: `asdlc stop` prints what it stops before it sends the signal; the result is a second
   message. This is what the task asks of the command.
2. Review item 2, in part: `stop` sends nothing when the run record already has `Ended`; after the signal it reports
   the `Outcome` the record then shows (`cancelled`, or `completed` when the run finished by itself). Not done:
   restricting the stop to the provider-call interval.
3. Review item 4, whole: the notice refresh writes the run record beside the file and renames it into place, as
   `lock.ts` does for `owner.md`.
4. Review item 5, in part: in each of the four adapters an absent request timeout means no deadline, as D-2 says.
   The test keeps its present assertions; one valid `completed` case is enough.
5. Review item 6, in part: no renewal is scheduled once the run is releasing its locks; a renewal that fails while
   the provider still runs is printed, not discarded.

Not in this round: review item 3 (the activity of an earlier attempt shown after an interrupted run was restarted
and then passed its limit; unreadable activity told apart from none). It needs three rare events together; the
session can read the activity file itself.

## 2026-11-30 — note by the manager after R-T-009-2 (appended)

R-T-009-2: revise, two corrections, both inside the disposition above; second cycle. Both are done as the review
states them, and no more: (1) `stop` does not throw when the process is gone at the moment of the signal; it reports
the record's path and what the record shows, and words each case by what is known; (2) the renewal warning states
the lock, the time, the reason and that the run goes on, points to `lock status`, and predicts no takeover. A third
review that finds another instance of these classes freezes the scope.

## 2026-11-30 — disposition by the manager after R-T-009-3 (appended)

R-T-009-3: escalate, third review, one finding of the same class: for a recorded outcome other than `cancelled`,
`stop` prints "nothing was stopped", and for `failed` that can be untrue. The scope is frozen here: the builder
makes the reviewer's option 1 and nothing else — `stop` prints the record's path and the recorded outcome and
infers nothing about what the signal did; exit codes and process control stay; the two assertions follow and
`Outcome: failed` gets one. The manager took this without asking the owner: it removes a statement the tool cannot
know, it is one sentence, and it is reversible. Whatever a further review finds in this class is filed as a
follow-up finding; no further builder round is run on this task for it.
