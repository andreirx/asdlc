# T-003 — test report (builder: the manager session, bootstrap exception F-008)

Candidate: e5b6f10de8c2aed436d30132a04ebdc38286f1c4+29b1e657a3a90f63ee7ebe4c2f9a9481b747600775445a07aa2177498330bb72
(stored output `process/verification/outputs/T-003/candidate.txt`; computed by `tools/candidate` over `src/`, 62 files.
There is no builder run record and no stored patch: this build did not go through `run-role`. See F-013 item 2.)

## Checks

All evidence paths are under `process/verification/outputs/T-003/`.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Types | `npm run typecheck` | 0 errors | 0 errors, exit 0 | EXECUTED | `typecheck.txt` |
| Whole suite | `npm test` | all suites pass; the 98 tests of the baseline still pass | 18 suites, 117 tests pass, exit 0 | EXECUTED | `test.txt` |
| T-003 cases by name | `npm test -- src/tools/run-role.test.ts src/tools/run-role-restart.test.ts src/tools/lock.test.ts src/core/assignments.test.ts --verbose` | 19 pass | 19 pass | EXECUTED | `test-T-003-cases.txt` |
| Dry run on this repository | `npm run asdlc -- run-role --role builder --task T-003 --purpose implement --dry-run` | the provider command line, no file written | `claude --print … --model claude-opus-5-5 --effort high --dangerously-skip-permissions -p -`; `git status` unchanged by it | EXECUTED | `dry-run-builder.txt` |
| Roles that cannot be launched here | the same for reviewer, trace-verifier, bookkeeper | each reports its reason, exit 0 | no candidate recorded; no assignment; needs `--run` | EXECUTED | `dry-run-other-roles.txt` |
| Doctor | `npm run asdlc -- doctor .` | no new gap | the three input skeletons of F-012, nothing new | EXECUTED | `doctor-self.txt` |
| Planted defect | patch limited to the task's `Files` (`git add -A -- <scope>`), then the contamination test | the test fails | failed on the out-of-scope paths; the line was restored | EXECUTED | not stored (the command output was read in the session only) |
| Live provider run | — | — | — | NOT RUN | the exit criterion asks for the fake provider first; a live run is T-005 |

## Requirements

| LLR | Result | Test (in `src/tools/` unless stated) |
|---|---|---|
| LLR-001 one role, its pack, dry run, no assignment | PASS | run-role.test "LLR-001, LLR-002", "LLR-001: --dry-run"; `src/core/assignments.test.ts` |
| LLR-002 run record, accounting at launch | PASS | run-role.test "LLR-001, LLR-002" (the record is read while the provider runs); "LLR-006: the bookkeeper" |
| LLR-003 `fresh <id>`, `continued <id>`, `--fresh` | PASS | run-role.test "LLR-003, LLR-008 c/d"; restart test (`--resume` on the real Claude command line) |
| LLR-004 candidate identity | PASS | run-role.test "LLR-004" |
| LLR-005 patch, snapshot, contamination | PASS | run-role.test "LLR-005, LLR-006" |
| LLR-006 evidence and record placement | PASS, one part UNVERIFIED | same test and "LLR-006: the bookkeeper". UNVERIFIED: placement for the verifiers, challenger and rebutter is the same code path with another prefix; only reviewer and bookkeeper are exercised |
| LLR-007 lock tool, takeover | PASS | lock.test (6 cases); run-role.test "LLR-007, LLR-008 a" |
| LLR-008 interruption and restart | PASS | run-role-restart.test (SIGKILL of the `run-role` process, real Claude adapter, fake `claude` command) |
| Must not change `process/input/` | PASS | `git status --short process/input` is empty |

Task acceptance cases: shared-tree contamination → LLR-005 test; context accounting → LLR-002 test; fresh-session
identity → LLR-003 test. Exit criterion (interruption and restart with a fake provider before any live run) → LLR-008 test.

## Files changed and why

- `src/tools/run-role.ts` (new) — the tool. LLR-001, 002, 003, 006, 008.
- `src/tools/candidate.ts`, `src/core/candidate.ts` (new) — identity, patch, snapshot. LLR-004, 005.
- `src/tools/lock.ts` (new) — locks and takeover. LLR-007.
- `src/core/assignments.ts` (new) — reads the assignments table. LLR-001.
- `src/core/run-record.ts` — the Markdown run record replaces the carried `RunRecord`, `RunInputProvenance`,
  `RunInputIdentity` and `RunChannelIdentityRecord` types, which nothing used (LLR-002; a second, unused record shape
  under the same name would mislead). `RunStatus`, `PromptRef`, `RunOutputArtifact` stay: the provider port uses them.
- `src/core/task.ts` — `withStatusLine`, `withLogLine`: the two edits tools make to `status.md` (LLR-003, 007).
- `src/core/packs.ts` — `tableWithHeader` exported so the assignments reader uses the same table parser (LLR-001).
- `src/application/ports/provider-runner.ts` — optional `prepareRunDelivery` on the port; all four adapters already
  have the method; `--dry-run` needs it through the port (LLR-001).
- `src/cli/asdlc.ts` — `run-role` and `lock` commands; the provider adapters are built here and nowhere else.
- `src/tools/orient.ts` — one note corrected: it said `run-role` produces lexmap hints; it does not (F-013 item 3).
- Tests: `src/tools/run-role.test.ts`, `run-role-restart.test.ts`, `lock.test.ts`, `src/core/assignments.test.ts`.
- Outside `Files`, made as the manager: `process/PROCESS.md` and its template copy — two rows of the header-key
  table (`Conversation` now `fresh <id>`; new key `Outcome`, read by `run-role`).

## Abstractions introduced

- Optional port method `prepareRunDelivery`: users — `run-role --dry-run`; implemented by the Claude, Codex,
  Antigravity and Copilot adapters. Axis: implementations grow (providers), the operation is fixed. Rejected: calling
  each adapter class directly from `run-role`, which would make the tool depend on four concrete adapters.
- No new module boundary, port or dependency. The fake provider in the tests implements the existing port.

## Key end-to-end output

`run-role-restart.test.ts`: `run-role` killed while the provider is blocked leaves the launch record and two locks;
after the 1 s lease the same command prints `Run T-B-builder-1 (an interrupted run, repeated): completed.`; the third
call prints `Not launched … already completed with the same pack`; `--again` gives `T-B-builder-2` with
`Conversation: continued fake-session-1` and `--resume fake-session-1` on the provider's command line.

## Not done, gaps, limits

- See F-013 for the six points that need the owner's word.
- Not in this task: the bookkeeper's `--record` mode; lexmap hints in a pack; a 120-minute timeout read from a task
  record (every run uses 20 min).
- The activity stream of a snapshot run stays in the snapshot (only the transcript is copied to the main tree).
- Maturity: PROTOTYPE. No live provider has run through `run-role`.

## 2026-11-30 — revise round 1, after R-T-003-1 (builder session, purpose revise)

Governed by the owner's disposition at the end of `task.md`: correction 1 in code, corrections 2, 3, 4, 5, 8, 9 and
10 as one ledger line each, 6 withdrawn by a changed rule, 7 not required, the DECISION_REQUIRED answered with
nothing added. Baseline `e5b6f10`; the earlier uncommitted T-003 work and the manager's process edits were in the
tree and are left as they were.

Candidate after this round: `e5b6f10de8c2aed436d30132a04ebdc38286f1c4+120dbd8406ba49cddcf7b8aa1138afd571c29132550c61ea45122f386c1074bc`
(63 files under `src/`; `revise1-candidate.txt`). There is still no builder run record or stored patch (F-013 item 2).

### Correction 1 — the rule that closes the class

A value becomes part of a path only after it is checked: a task id, run id, lock name or lock token must be a plain
name (`isPlainName`, `core/layout.ts`: a letter or digit, then letters, digits, `.`, `_`, `-`; so never empty, `.`,
`..` or a separator); a `Candidate` must parse as `<hex>+<hex>` and the path is built from the parsed halves. The
check comes before any file is touched; a failed check is an error (lock tool, `removeSnapshot`) or a "not launched"
reason (`run-role`).

The class is wider than the three places in the review. The lock token also becomes a path: `<name>.expired.<token>`
on takeover (the token is read from `owner.md`, a record), `<name>.released.<token>` and `owner.md.<token>` (the token
comes from the command line). A token such as `x/../../../escaped` in an expired lock's owner file made a takeover
rename the lock folder to `process/escaped`. These are covered by the same rule.

Every delete or rename in `src/` was listed (`grep -rnE "\b(rm|rename|unlink|rmdir…)\("`, excluding tests). Not
covered: `lock.ts` `create` (prepared name from a fresh random token), `candidate.ts` index files (pid and time), the
Claude adapter's `livePath` (not built from these ids). Reads built from a task id in `orient` are not changed: the
correction names deletes and renames.

### Checks (evidence under `process/verification/outputs/T-003/`)

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| New cases fail before the fix | `npm test -- src/tools/lock.test.ts src/tools/candidate.test.ts src/tools/run-role.test.ts -t "correction 1\|not a candidate identity\|plain file name"` on the unfixed code | the 3 cases fail for the intended reason | 3 failed; the run-role case failed with `ENOENT … outside/keep.txt`: `run-role` had deleted the neighbouring folder through a record's `Candidate: ../../../outside` | EXECUTED | `revise1-before-fix.txt` |
| Token case fails without the token checks | the token case, on a copy of `src/` in `/private/tmp/T-003-pre` with the three token checks removed by `sed` (copy removed afterwards) | fails | failed: "Received promise resolved instead of rejected" (the takeover went ahead) | EXECUTED | `revise1-token-check-removed.txt` |
| Types | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | `revise1-typecheck.txt` |
| Whole suite | `npm test` | all pass; the 117 earlier tests still pass | 19 suites, 121 tests pass, exit 0 | EXECUTED | `revise1-test.txt` |
| Correction 1 cases by name | the four cases, `--verbose` | 4 pass | 4 pass | EXECUTED | `revise1-correction1-cases.txt` |
| The CLI on escaping names | `asdlc lock release .. …`, `lock take ../x …`, `lock status .`, `lock renew worktree --token ../../x`, `run-role --task ../tasks/T-003 --dry-run`, each with `--root` a temporary root | refused with the reason; nothing written | `lock` exits 2 with "… is not a plain name …"; `run-role` prints "Not launched … not a plain name", exit 0; the temporary root holds only what was put there | EXECUTED | `revise1-cli.txt` |
| `process/input/` unchanged | `git status --short process/input` | only the four human files the manager added | the same four, untracked | EXECUTED | (read in the session) |

What the new tests assert (the oracle: neighbours survive, nothing is launched):

- `lock.test.ts` "a lock name that is not one plain file name …": owner files with a known token are planted where
  `..`, `.` and `` would resolve (`process/.local`, the locks folder); for seven escaping names every lock function
  rejects; `keep.txt`, both planted owner files, the real `worktree` lock and a `status.md` above the tasks folder are
  byte-for-byte unchanged; both folders hold exactly what they held.
- `lock.test.ts` "a token that is not a plain name moves nothing": an expired lock with a dead pid whose owner file
  carries `x/../../../escaped` is not taken over; release and renew with that token are refused; nothing appears
  under `process/`.
- `candidate.test.ts`: `removeSnapshot` rejects seven values (`../../../outside`, `..`, `.`, ``, `../candidates`,
  `other`, `<hex>+../../..`); `buildSnapshot` returns `no-patch` for them; `outside/keep.txt`, a sibling snapshot
  folder and `process/.local/keep.txt` survive.
- `run-role.test.ts` "R-T-003-1 correction 1": a builder record with `Candidate: ../../../outside` on a task in state
  `specified` (so run-role removes snapshots): the builder run goes ahead as `T-B-builder-2` and `outside/` survives;
  five escaping task ids and an escaping `--run` launch nothing, make no provider call, and leave
  `git status --porcelain --ignored` unchanged.

### Files changed in this round and why

- `src/core/layout.ts` — `isPlainName`, `notPlainName`, `plainName`: the one check and its message (correction 1).
- `src/tools/lock.ts` — `lockDir` checks the name; `takeLock` checks it before it creates anything; `renewLock`
  and `releaseLock` check the token; `takeOverExpired` checks the observed token before it builds the aside path;
  `readLock` is `async` so that a refused name is a rejected promise like the others. `fileSafe` is no longer applied
  to lock names: a name that needed it is now refused instead of mapped onto another name.
- `src/tools/candidate.ts` — `snapshotAbs`: the snapshot path from the parsed candidate, or an error;
  `removeSnapshot` uses it; `buildSnapshot` builds every path from the parsed identity.
- `src/tools/run-role.ts` — the task id and `--run` are checked first; a comment says a bad `Candidate` is skipped.
- Tests: `src/tools/lock.test.ts` (two cases), `src/tools/candidate.test.ts` (new), `src/tools/run-role.test.ts`
  (one case).
- `process/output/ledger/src.md` — the rule above, and one line each for corrections 2, 3, 4, 5, 8, 9 and 10.

Abstraction: `plainName` / `isPlainName` / `notPlainName` (three functions, one rule). Users: `lock.ts` (`plainName`)
and `run-role.ts` (`isPlainName`, `notPlainName`). Force: the same check is needed at four consumers. Rejected: a
regex at each consumer, which would let the rule drift between them.

Preservation: lock names in use are task ids, `worktree` and run ids `<T>-<role>-<n>`; all are plain names (the
existing lock, run-role and restart tests pass unchanged). The candidate identity format is unchanged.

### Not done, limits

- Corrections 2, 3, 4, 5, 8, 9, 10: no code, by the owner's disposition; ledger lines only. 6 and 7: nothing.
- Containment through a symbolic link (the review asked for it; the disposition asks only for validating the
  identifier). When `process/.local` or `process/.local/candidates` is itself a link, the paths follow it. Stated in
  the ledger.
- `orient` still reads files under a task id that is not a plain name (reads only; outside correction 1).
- No live provider run. Maturity stays PROTOTYPE.

## 2026-11-30 — revise round 2 (builder session, purpose revise, continued conversation)

Governed by the two entries appended to `task.md` on 2026-11-30: "correction 9 of R-T-003-1 is required after all"
and "the candidate snapshot is removed". Correction 1 is kept as it was. Baseline `e5b6f10`; the earlier T-003 work
and the manager's process edits were in the tree and are left as they were.

Candidate after this round: `e5b6f10de8c2aed436d30132a04ebdc38286f1c4+48dab5ef2609f90620581c339019deba1acb8389bccae6e2bf35553a02b5dce3`
(62 files under `src/`; `revise2-candidate.txt`).

### What changed

- **The snapshot is removed.** No stored patch, no snapshot worktree, no digest comparison against it, no snapshot
  cleanup, no "changed paths outside Files" line. Every role works at the repository root; the pack of every role is
  resolved there. For a reviewer or a trace or coverage verifier, `run-role` computes the candidate from the tree at
  launch, states it in the task context and writes it into the run record. When the newest builder run that recorded
  a candidate recorded another one, one line names both, in the context and in the run record; the role is launched.
- **A consequence, handled: the pack's diff now leaves out `process/output/tasks/*/status.md`.** At the root, the
  reviewer's `diff` contained `status.md`, which `run-role` rewrites after every run (`Reviewer conversation: r-1`).
  A repeated identical review request was then launched again instead of being reported as done (LLR-008 c, an
  existing obligation; observed: the diff row was the only accounting row that differed between two identical
  requests). The comparison already leaves out the `status.md` row for this reason; the same file is now left out of
  the diff. A pack that needs a status file delivers it as its own file. The diff's label says so.
- **Correction 9.** The provider of a stored conversation id is the `Provider` of the newest run record of that role
  that names the id. When it is not the provider assigned now, the id is not sent: the run is fresh, and one line
  in the run record says why. The rule that closes the class: after a fresh run (provider change, `--fresh`, or no
  stored id), `status.md` holds the id that run returned, or `none`. An id no run record names is continued as before.

### Checks (evidence under `process/verification/outputs/T-003/`)

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Types | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | `revise2-typecheck.txt` |
| Whole suite | `npm test` | all pass | 18 suites, 121 tests pass, exit 0 | EXECUTED | `revise2-test.txt` |
| T-003 cases by name | `npm test -- src/tools/run-role.test.ts src/tools/run-role-restart.test.ts src/tools/lock.test.ts src/core/assignments.test.ts --verbose` | all pass | 23 pass | EXECUTED | `revise2-T-003-cases.txt` |
| The tests detect the changes | the new reviewer test on a copy of `src/` and `template/` without the `status.md` exclusion (A); the correction 9 test on a copy that sends the stored id whatever its provider (B); copies in `/private/tmp/T-003-pre2`, removed | each fails for the intended reason | A fails at "the same review request again: done" (`ran` instead of `not-launched`); B fails at "B receives a fresh request" (a resume request was sent) | EXECUTED | `revise2-checks-without-the-change.txt` |
| Reviewer on this repository | `npm run asdlc -- run-role --role reviewer --task T-003 --purpose re-review --dry-run` | the codex command at the root, the tree's candidate, no file written | as expected; `git status --porcelain --ignored` unchanged; the diff row's label names the status files as excluded | EXECUTED | `revise2-dry-run-reviewer.txt` |
| Candidate | `candidateOfTree(cwd, ['src/'])` | — | as above | EXECUTED | `revise2-candidate.txt` |

What the changed tests assert:

- `run-role.test.ts` "the snapshot removed" (replaces the shared-tree contamination case): the builder's record holds
  the tree's candidate and no patch line; the reviewer request has `workingDir` = the repository root, read-only,
  review mode, a fresh conversation; its context holds `Candidate: <the tree's candidate>` and no "newest builder run"
  line; the pack's diff is the tree's; its record names the candidate; `process/.local/candidates` does not exist;
  `git worktree list` has one line; the same request again launches nothing; `--again` places `R-T-B-2.md` and
  continues `r-1`; a failed run places nothing. After an in-scope edit, the next reviewer is launched, and its context
  and run record carry the line naming `T-B-builder-1`'s candidate and the tree's new one; its record names the new one.
- `run-role.test.ts` "correction 9": claude records `a-1`; with the "straightforward" column (codex) the next run is a
  fresh request, completes as `fresh unknown`, `status.md` reads `none` and no longer holds `a-1`, and the run record
  carries the reason; codex then records `b-1` and the next codex run continues it; back on claude, `b-1` is not sent
  and `a-2` replaces it; an id written by hand is continued.
- `run-role.test.ts` LLR-003: after `--fresh` with no returned id, `status.md` reads `none`.
- `run-role-restart.test.ts`: the finished run leaves no `process/.local/candidates`, and its recorded candidate
  equals the tree's.
- `src/tools/candidate.test.ts` is deleted: it tested only `removeSnapshot` and `buildSnapshot`, which are gone.
  Correction 1 still has its lock tests and the run-role test with `Candidate: ../../../outside` in a record.

### Files changed in this round and why

- `src/tools/candidate.ts` — the patch, the snapshot and their paths removed; it computes the identity and writes
  nothing; the byte-output git helper and its environment parameter served only the patch and are folded into one.
- `src/core/candidate.ts` — `parseCandidate` removed: its only users were the snapshot functions.
- `src/core/layout.ts` — `CANDIDATES_DIR` removed (it was in the baseline; nothing uses it now) and "candidates"
  dropped from the comment on `.local`.
- `src/tools/run-role.ts` — no snapshot: every role at the root; judging roles get the tree's candidate and the
  one-line difference; `providerOfConversation` and the fresh-run rule (correction 9); the module comment and the
  builder's context sentence say what happens now.
- `src/tools/orient.ts` — the diff leaves out the tasks' `status.md`; its label says so.
- Tests: as listed above.
- Records: dated corrections appended to LLR-001, LLR-003, LLR-005, LLR-006 and F-013 (items 1 and 2 settled);
  ledger entry for this round.

Abstraction: none new. `providerOfConversation` and `builtCandidate` are local functions of `run-role`.

### Not done, limits

- Corrections 2, 3, 4 (moot now), 5 (moot now), 8 and 10: no code, by the owner's disposition.
- An id written by hand into `status.md` is still sent as a resume request; if its provider differs, that run fails
  and the session uses `--fresh` (ledger).
- No live provider run. Maturity stays PROTOTYPE.
