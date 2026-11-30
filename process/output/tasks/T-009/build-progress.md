# T-009 — build progress (builder)

## 2026-11-30 — run T-009-builder-1, purpose specify

Baseline: `08567d5` (HEAD at launch). Pre-existing tree changes, not mine: `process/output/tasks/T-009/status.md`
(run-role's `Start commit` line) and `process/output/tasks/T-009/runs/` (the run record).

Level C asks for brief LLRs and no design note. No LLR named T-009, so this run's deliverable is the LLRs; no code
was changed. Implementation comes after their review.

Written:
- `process/output/llr/LLR-022.md` — `run-role` reads the time limit from the `Timeouts` sentence of
  `input/assignments.md`; 20 min (PROCESS.md §11) when it cannot be read. Open point D-1: the 120-min long-proof value.
- `process/output/llr/LLR-023.md` — past the limit the provider is not stopped; the run record's launch form carries a
  past-limit paragraph (limit, since when, newest 5 activity events, the stop command), refreshed at each lock
  renewal; the finished record keeps one line; `asdlc lock status` prints the paragraph for a `run-role` lock. The
  Claude stall watchdog stays (owner, `human-2026-11-30-17-48.txt`). Decision D-2: how an adapter is told "no deadline".
- `process/output/llr/LLR-024.md` — `asdlc stop <runId>`: prints what it stops, sends SIGTERM to `run-role`, which
  stops the provider through the adapter and records `Outcome: cancelled`. Decision D-3: the stop request in the port.
- `process/output/findings/F-022.md` — PROCESS.md §11 and the `Outcome` row (outside `Files`) need new words after T-009.

Checks:

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Where the limit and the kills are today | `grep -n` over run-role, the CLI, the four adapters, the port, assignments.md, PROCESS.md, lock (the file's header lists them) | run-role passes a fixed 20 min; every adapter kills at `request.timeout ?? 300000`; only Claude has a stall watchdog; no code reads `Timeouts`; the port has no stop field | as expected | EXECUTED | `process/verification/outputs/T-009/specify-time-limit-sites.txt` |
| Callers of `provider.run` outside tests | `grep -rn "provider.run(\|\.run(request" src` | only `src/tools/run-role.ts` | `src/tools/run-role.ts:296` only | EXECUTED | quoted here (one line) |
| A stall watchdog test exists | `grep -rln "RELAY_STALL\|stall" src` (test files) | — | no adapter test; one unrelated match in `orientation.test.ts` | EXECUTED | quoted here |

NOT RUN: the test suite (`npm test`). No code changed in this run.

Facts the implementer needs (from the source, not in the code's comments):
- An adapter given no `timeout` kills at 5 min today (`defaultTimeout: 300_000` in all four), so removing the deadline
  is an adapter change, not only a `run-role` change (D-2).
- Codex, Antigravity and Copilot signal their direct child only; Claude signals its process group. LLR-024 keeps that.
- After D-2, a hung Codex, Antigravity or Copilot run is never stopped by a tool: no stall watchdog there.

## 2026-11-30 — run T-009-builder-2, purpose implement

Baseline: `446dbf4` (HEAD at launch; the task's start commit is `08567d5`). Pre-existing tree change, not mine:
`process/output/tasks/T-009/runs/T-009-builder-2.md` (run-role's record of this run). The manager took D-1, D-2 and D-3
as recommended (`status.md`, log of 2026-11-30).

What was built, by requirement:

| Requirement | Where | What |
|---|---|---|
| LLR-022 | `src/core/assignments.ts` `readTimeLimit`, `FALLBACK_TIME_LIMIT_MINUTES`; `src/core/run-record.ts` `timeLimitLine`, `limitText`; `src/tools/run-role.ts` | The limit is the first `<n> min` of the first `Timeouts:` line, read at each launch; 20 min when unreadable, said in one line. Launch form, finished form and dry run state the limit and its source. `RunRoleDeps.timeoutMs` became `timeLimitMs`. |
| LLR-023, D-2 | the four adapters; `src/application/ports/provider-runner.ts` | An absent `timeout` means no deadline: the 5-min `defaultTimeout` is gone, a deadline timer is armed only when one is given. `run-role` passes none. The Claude stall watchdog is unchanged. |
| LLR-023 | `src/core/run-record.ts` `pastLimitNotice`, `activityLine`, `pastLimitEndLine`, `pastLimitNoticeOf`; `src/tools/run-role.ts` | At the limit, and at each renewal after it, the launch form is written again with the paragraph (limit, since when, owner's sentence, 5 newest events, `asdlc stop <runId>`). The writes are chained; none comes after the call ends. The finished record keeps one line. |
| LLR-023 | `src/tools/lock.ts` `pastLimitNoticeOfLock`, `runOfOwner`, `findRunRecord`; `src/cli/asdlc.ts` | `lock status` adds the paragraph for a lock held by `run-role <runId>` whose record has no `Ended`. |
| LLR-024, D-3 | port field `stop?: AbortSignal`; the four adapters | When aborted, the adapter runs its existing stop sequence; the result is `cancelled` with error "Stopped on request: …". |
| LLR-024 | `src/tools/stop.ts`; `src/cli/asdlc.ts` (`stop` command, SIGTERM handler, usage) | `asdlc stop <runId>`: refuses with its reason (exit 1; 2 for a name that is not plain), else prints what it stops, sends SIGTERM to run-role, waits up to 30 s for the lock release, prints the record path and `Outcome`. run-role, while the call runs (`StopRequest.running`), turns SIGTERM into the stop request; at any other time SIGTERM ends the process (exit 143). |

Local choices the LLRs left to the builder:
- The handler stays armed from just before the provider call until the finished record is written (not only while
  the call runs), so a SIGTERM in that short window cannot leave a record without `Ended`.
- `readTimeLimit` also reads `mins`, `minute` and decimals (`0.02 min`, used by the end-to-end check). A limit that
  is not whole minutes is written in ms.
- `run-role` reads the activity log with `readActivityEvents` (`src/adapters/activity/ndjson-log.ts`), the reader the
  viewer uses. This is the first import of an adapter module from `src/tools/` other than the view server. Rejected
  alternative: a second parser of the same file in `tools/`.
- A correction outside the LLRs, needed for the tests to be reliable: `run-role`'s lock renewal is
  `renewLock(...).catch(() => undefined)`. A renewal still in flight when the run ends met the released lock folder,
  and its rejection was unhandled. It failed one full-suite run
  (`process/verification/outputs/T-009/implement-npm-test-run1-renewal-race.txt`); in the real CLI an unhandled
  rejection ends the process. A failed renewal cannot recreate a lock: the folder is gone.
- Adjacent defect, not fixed (LLR-024 keeps the direct-child signal): F-023, a Codex, Antigravity or Copilot provider
  with a running child does not end when it is stopped (`adapter-stop-grandchild.txt`).

Checks (all on the working tree of this run):

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Baseline suite before any change | `npm test` | all pass | 24 suites, 253 tests pass | EXECUTED | quoted here (not stored; the tree was the baseline commit) |
| Full suite | `npm test` | all pass | 27 suites, 278 tests pass (25 new) | EXECUTED | `process/verification/outputs/T-009/implement-npm-test.txt` |
| Full suite, first run after the change | `npm test` | all pass | 1 failure: the renewal race above | EXECUTED | `…/implement-npm-test-run1-renewal-race.txt` |
| Typecheck and build | `npm run typecheck`, `npm run build` | exit 0 | exit 0, exit 0 | EXECUTED | `…/implement-typecheck-build.txt` |
| Timing-sensitive suites, five repeats | jest on `run-role-time-limit`, `stop`, adapters `stop` | 23 pass each time | 23 pass, five times | EXECUTED | `…/implement-repeat-timing.txt` |
| End to end, real CLI and shipped Claude adapter, fake `claude` | `implement-e2e-stop.sh <checkout>` (`Timeouts: 0.02 min`) | dry run names the limit; past it `lock status` shows the notice and 3 events; `stop` exits 0 and names what it stops; record `Outcome: cancelled`; provider gone; no lock left | as expected | EXECUTED | `…/implement-e2e-stop.txt`, script `…/implement-e2e-stop.sh` |
| The direct-child adapters and a provider's child | jest, Codex case with a child command | — | the call does not end within 20 s | EXECUTED | `…/adapter-stop-grandchild.txt` (F-023) |
| No deadline armed when no `timeout` is given | inspection of the four adapter diffs | `termTimer` only when `effectiveTimeout` is defined; no `defaultTimeout` default | as expected | OBSERVED | `git show` of this round's commit |
| Stall watchdog unchanged | inspection of the Claude adapter diff | no line of the watchdog changed | as expected | OBSERVED | the same commit |

Oracle coverage, by LLR (tests in `src/tools/run-role-time-limit.test.ts`, `src/tools/stop.test.ts`,
`src/adapters/providers/stop.test.ts`, `src/core/assignments.test.ts`): LLR-022 — every oracle line (30 min, 45
minutes, no line, no number, the role still launched). LLR-023 — the exit (100 ms limit, 300 ms lease, notice while
running, lock status, completed, file written after the limit), a short run has no notice, the `csv` fence case, no
log and an empty log, the owner's sentence quoted. LLR-024 — run-role stop unit (cancelled, note, both locks free, next
command is run 2), each adapter aborted while running and before the call, the real-process `asdlc stop`, every
refusal (free lock, dead pid, `worktree`, a task lock, `../x`), the wait that expires.

Not covered by a test: the 30-s wait of `stop` at its real length (tested at 100 ms); SIGTERM before the provider call
(exit 143; inspection only); a deadline-free run of more than 5 min (D-2; inspection only).

## 2026-11-30 — run T-009-builder-3, purpose revise (round 1, after R-T-009-1)

Baseline: `4236c69` (HEAD at launch). Pre-existing tree change, not mine: `process/output/tasks/T-009/runs/T-009-builder-3.md`.
The round does the manager's five items (task.md, disposition after R-T-009-1) and no more. Review item 3 is not
done, by that disposition.

| Disposition item (review item) | Change | Rule that closes the class |
|---|---|---|
| 1 (1) | `stopRun(root, runId, say, opts)` (`src/tools/stop.ts`): the paragraph goes to `say` before the signal; the returned text is the second message. The CLI passes `process.stdout.write`. | Nothing is sent before what is stopped has been written. |
| 2 (2, in part) | `stop` sends nothing when the record has `Ended` (exit 1, says the outcome and that run-role is releasing the lock). After the release it reports the record's `Outcome`: `cancelled` exit 0; any other outcome "the run ended by itself before the stop took effect; nothing was stopped", exit 1; no `Ended` "Outcome: unknown …", exit 1. Not done: limiting the stop to the provider-call interval. | `stop` reports what the record says, never "stopped" from the lock release alone. |
| 3 (4) | The notice refresh writes `<record>.md.new` and renames it onto the record (`src/tools/run-role.ts`). Every reader of `runs/` takes `*.md` names only (`core/candidate`, `tools/gate`, `newestRunNumber`). | A record rewritten while a run goes on is replaced whole, by rename. |
| 4 (5, in part) | In the four adapters the deadline is `request.timeout` only; the `defaultTimeout` config field is removed (no caller set it: `grep -rn defaultTimeout src template`). One valid `completed` case added (Claude adapter, valid stream output, no timeout). | An adapter arms a deadline only when the request gives one. |
| 5 (6, in part) | No renewal starts once the run is releasing (`releasing` flag); renewals in flight are settled (`await Promise.all(renewals)`) before the locks are released. A renewal that rejects, or returns `no-lock` or `not-the-holder`, while the run goes on is passed to `RunRoleDeps.warn` (the CLI: standard error) and kept as a note of the finished record. The `.catch(() => undefined)` of the implement round is gone. | A lock is released only after its renewals have settled; a failed renewal is said, never discarded. |

Checks (all on the working tree of this run):

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Full suite | `npm test` | all pass | 27 suites, 282 tests pass (4 new, the stop unit cases extended) | EXECUTED | `process/verification/outputs/T-009/revise1-npm-test.txt` |
| Typecheck and build | `npm run typecheck`, `npm run build` | exit 0 | exit 0, exit 0 | EXECUTED | `…/revise1-typecheck-build.txt` |
| Timing-sensitive suites, five repeats | jest on `run-role-time-limit`, `stop`, adapters `stop` | 27 pass each time | 27 pass, five times | EXECUTED | `…/revise1-repeat-timing.txt` |
| End to end (the implement round's script, unchanged) | `zsh …/implement-e2e-stop.sh <checkout>` | paragraph before the result; `Outcome: cancelled`; stop exit 0; provider gone; no lock left | as expected | EXECUTED | `…/revise1-e2e-stop.txt` |

What each new or changed test asserts:
- `stop.test.ts`, unit: the order of the `say` call and the signal (`['say Stopping run …', 'terminate 4242']`); the
  returned text holds only the record path and outcome; a run that ends `completed` while the stop waits → exit 1 and
  "ended by itself"; an ended record with a held lock and a live pid → nothing said, nothing sent, exit 1.
- `run-role-time-limit.test.ts`: every read of the record during 500 ms of refreshes (limit 50 ms, refresh every 50 ms)
  has the same accounting block, and `runs/` holds only `T-B-builder-1.md` afterwards; twelve runs ending at 40–73 ms
  around renewals every 50 ms release both locks with no warning and no renewal note; with the worktree lock folder made
  read-only during the call, `warn` gets "Lock renewal of worktree failed … EACCES …" and the finished record holds the
  same line.
- adapters `stop.test.ts`: a Claude command with valid output and no timeout ends `completed` with its text.

Limits of these checks: the refresh test reads while renames happen; it cannot show a torn read of the old in-place
write would have happened on this machine (the old code was not run against it). The twelve-run test shows no failure
at the end of a run; it cannot force a renewal to be exactly in flight at the release. The 30-s wait of `stop` and a
run of more than 5 min stay as in the implement round (not tested at their real length).

## 2026-11-30 — run T-009-builder-4, purpose revise (round 2, after R-T-009-2)

Baseline: `43fc062` (HEAD at launch). Pre-existing tree change, not mine: `process/output/tasks/T-009/runs/T-009-builder-4.md`.
The two corrections of R-T-009-2, as the manager's note in task.md states them, and no more.

| Correction | Change | Rule that closes the class |
|---|---|---|
| 1 | `src/tools/stop.ts`: the signal call is caught. ESRCH → "SIGTERM was not sent: process <pid> no longer exists (ESRCH)."; any other refusal → "… the system refused it (<code>)."; then the record's path and what it shows; exit 1; nothing more is sent. One function, `recordReport`, words every outcome after the signal: `cancelled` (exit 0); another outcome "the record does not read cancelled: the run ended with its own outcome before the stop reached the provider; nothing was stopped"; `Ended` without a readable `Outcome` "not recorded … whether the stop ended the run is not known"; no `Ended` "not recorded — the record has no Ended line"; no record "not known". The ended-record refusal before the signal now says what was read (the record has Ended, its Outcome, the lock still held by run-role, process N) and no longer "which is releasing it". | Every sentence of `stop` after "Stopping run …" states what it read (the lock, the record) or what the signal call returned; what it cannot tell is said as not known. |
| 2 | `src/tools/run-role.ts`: the renewal warning reads "Lock renewal of <name> failed at <time> (<reason>); the run goes on. See asdlc lock status <name>." — no takeover prediction. Ledger: a dated correction. | A warning states the lock, the time, the reason and that the run goes on; it predicts nothing a later tool decides. |

Checks (all on the working tree of this run):

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Full suite | `npm test` | all pass | 27 suites, 282 tests pass (new cases added inside existing tests) | EXECUTED | `process/verification/outputs/T-009/revise2-npm-test.txt` |
| Typecheck and build | `npm run typecheck`, `npm run build` | exit 0 | exit 0, exit 0 | EXECUTED | `…/revise2-typecheck-build.txt` |
| Timing-sensitive suites, five repeats | jest on `run-role-time-limit`, `stop`, adapters `stop` | 27 pass each time | 27 pass, five times | EXECUTED | `…/revise2-repeat-timing.txt` |
| End to end (the implement round's script, unchanged) | `zsh …/implement-e2e-stop.sh <checkout>` | paragraph first, then `Outcome: cancelled`; stop exit 0; provider gone | as expected | EXECUTED | `…/revise2-e2e-stop.txt` |

New assertions (`src/tools/stop.test.ts`, the unit case): the reviewer's case — inside the signal call the run publishes
`Ended` and `Outcome: completed`, its lock is removed, and the call fails with ESRCH → exit 1, the exact text with
"SIGTERM was not sent: process 4242 no longer exists (ESRCH)." and the completed outcome, one signal attempt; ESRCH with a
record that has no `Ended`; EPERM; a release with `Ended` and no `Outcome`; the ended-record refusal's new words.
`src/tools/run-role-time-limit.test.ts`: the warning matches the new sentence exactly.

## 2026-11-30 — run T-009-builder-5, purpose revise (round 3, after R-T-009-3; scope frozen)

Baseline: `1726a6a` (HEAD at launch). Pre-existing tree change, not mine: `process/output/tasks/T-009/runs/T-009-builder-5.md`.
The manager's disposition: the reviewer's option 1 and nothing else.

- `src/tools/stop.ts` `recordReport`: for a recorded outcome other than `cancelled`, `stop` prints `Outcome: <outcome>` as
  the record reads, and no longer "the record does not read cancelled: the run ended with its own outcome before the stop
  reached the provider; nothing was stopped". Exit codes and process control are unchanged (exit 1). The two doc comments
  that described that inference now describe what is printed.
- `src/tools/stop.test.ts`: the two assertions follow (`Outcome: completed`, after a release and after ESRCH); one new
  case, a release whose record reads `Outcome: failed` → exit 1, `Run record: …\nOutcome: failed\n`.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Full suite | `npm test` | all pass | 27 suites, 282 tests pass | EXECUTED | `process/verification/outputs/T-009/revise3-npm-test.txt` |
| Typecheck and build | `npm run typecheck`, `npm run build` | exit 0 | exit 0, exit 0 | EXECUTED | `…/revise3-typecheck-build.txt` |
| End to end (the implement round's script) | `zsh …/implement-e2e-stop.sh <checkout>` | paragraph first, `Outcome: cancelled`, stop exit 0, provider gone | as expected | EXECUTED | `…/revise3-e2e-stop.txt` |
