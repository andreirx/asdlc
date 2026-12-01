# Ledger — src

2026-11-30 (T-003, run-role, locks, candidates). What the code does not say:

- The run lock and the working-tree lock of `run-role` are short leases (5 min, `ASDLC_RUN_LEASE_SECONDS`), renewed
  every third of that while the provider runs. After a killed `run-role`, the same command reports "locked … until"
  for at most one lease, then repeats the run. PROCESS.md §6 allows takeover only of an expired lock; a short lease is
  how a dead run frees the tree without changing that rule.
- A lock directory is prepared with `owner.md` inside and renamed onto its name; a rename onto an existing lock fails
  because that directory is not empty. `mkdir` then write would leave an ownerless lock when a process dies between
  the two calls.
- The candidate patch is taken through a private git index (`GIT_INDEX_FILE`); the real index and the tree are not
  touched. `git add` into that index writes loose objects into the repository's object store; `git gc` removes them.
- Each reviewer or verifier launch removes and rebuilds the snapshot of its candidate. Two such roles must not run on
  one candidate at the same time.
- A snapshot is a bare checkout plus the patch: it has no `node_modules`. A read-only reviewer cannot install them,
  so it can read tests there but not run them.
- Claude Code keeps conversations per working directory. A reviewer run in a new snapshot directory may fail to
  continue its earlier conversation; `--fresh` is the way through. Not observed yet: no live run.
- `run-role` reads the pack for a reviewer from the snapshot, not from the main tree, so the diff it delivers is the
  candidate's and not that of a tree another builder has moved.
- A run that asks for the same role, task and purpose with an unchanged pack is reported as done. The row of
  `status.md` is left out of that comparison, because `run-role` itself rewrites the conversation ids there.

2026-11-30 (T-003, revise round after R-T-003-1). The rule of correction 1, and one line for each review point the
owner did not require in code (task.md, disposition of R-T-003-1): the situation, and what a session does when it sees it.

- **Plain names (correction 1).** A task id, run id, lock name or lock token becomes part of a path only when it is
  a plain name (`isPlainName` in `core/layout`: a letter or digit, then letters, digits, `.`, `_`, `-`). A `Candidate`
  value becomes a snapshot path only when it parses as `<hex>+<hex>`. Any other value is refused before a file is
  touched: `run-role` reports "not a plain name" and launches nothing; `lock` exits 2 with the reason; a bad
  `Candidate` in a builder record is skipped when snapshots are removed. A new tool that builds a path from an id uses
  the same check. Not covered: a `process/.local` that is itself a symbolic link to another place.
- **A provider can outlive a killed `run-role` (correction 2).** The locks hold the pid of `run-role`, not of the
  provider, and Claude runs in its own process group. After one lease the same command repeats the run, possibly
  beside the old provider. Before rerunning a run whose record has no `Ended`, a session looks for that run's provider
  process (`ps`; `process/.local/activity/<runId>.ndjson` still growing). If it lives, the session stops it or lets
  it finish, then reruns.
- **Lock changes go by name after the token check (correction 3).** A takeover between the check and the change
  can let a stale release remove, or a stale renewal rewrite, the lock of its successor; a displaced newer lock can be
  left as `<name>.expired.<token>`. A session that sees a `*.expired.*`, `*.released.*` or `*.new.*` folder under
  `process/.local/locks/`, or an owner it does not expect, reads the owner files and their pids. It puts back the lock
  of a live process and removes the folder of a dead one.
- **One snapshot folder per candidate (correction 4).** Each reviewer or verifier launch removes and rebuilds
  `process/.local/candidates/<candidate>/`. The coordinator runs one judging role at a time on a candidate. A role
  that reports files that went missing from its snapshot is rerun with `--again`.
- **The candidate covers `Files`; the patch holds the whole tree (correction 5).** A later builder run with the same
  in-scope bytes and a different tree around them overwrites `<candidate>.patch` under the same candidate. Each
  builder run record states the patch's sha256. Before a session relies on a review of a candidate, it compares that
  sha256 with `shasum -a 256` of the stored patch. When they differ, it runs the reviewer again with `--again`.
- **"Nothing has changed" is decided by the pack's accounting (correction 8).** For a builder, the source tree is not
  compared. The assignment column is not compared. The history is the newest run of the task and role, of any
  purpose. A session that knows something changed (a source edit, another `--assignment`, a run of another purpose in
  between) and gets "already completed … nothing has changed" uses `--again`.
- **Conversation ids are reused whatever the provider (correction 9).** `Builder conversation` and `Reviewer
  conversation` in `status.md` are sent as a resume request to the provider the assignment now names. A `--fresh` run
  that returns no id leaves the old id there. A session passes `--fresh` on the next run when it changes
  `--assignment` to another provider, or when the last run record reads `Conversation: fresh unknown`.
- **A record can be placed and the run record left without `Ended` (correction 10).** A judging role's record is
  written before the run record is finished. A `run-role` killed between the two repeats the run on restart and places
  a second record, `R-<T>-<n+1>.md`. The finished run record is rewritten in place, and every failed placement is
  reported as "already exists". Before it reruns a run with no `Ended`, a session looks in
  `process/verification/reviews/` for a record of that task written after the run's `Started`. If one is there, the
  session does not rerun: it takes that record as the run's result and notes the missing `Ended` in its summary.

2026-11-30 (T-003, revise round 2: the candidate snapshot removed, correction 9 done). Corrections to the lines above,
and what the next session must know.

- **No patch, no snapshot.** The lines above on the private-index patch, the snapshot rebuilt at each launch, its
  missing `node_modules`, a reviewer's conversation in a new snapshot folder, and the pack read from the snapshot no
  longer apply: the owner removed the snapshot (task.md, 2026-11-30). Every role runs at the repository root; the
  reviewer and the verifiers are read-only there and read the tree itself. `process/.local/candidates/` is not used;
  a folder left there by an earlier build can be deleted by hand. The ledger lines on corrections 4 and 5 no longer
  apply, and neither does the `Candidate` half of the correction 1 line: a record's `Candidate` is compared, never
  used as a path.
- **What a judging role is told.** `run-role` computes the candidate from the tree when it launches a reviewer or a
  trace or coverage verifier. When the newest builder run that recorded a candidate recorded another one, the role's
  context and its run record carry one line naming both, and the role is still launched. A session that sees that
  line decides: review the tree as it is, or have the builder run again first. With one role in a worktree at a time
  (PROCESS.md §2), the line means someone changed the tree between the two runs.
- **The pack's diff leaves out the tasks' `status.md`.** `run-role` rewrites `status.md` after every builder and
  reviewer run (the conversation id). In the diff it made every reviewer pack new, so a repeated identical review
  request was launched again. The diff is the whole tracked diff minus session summaries, `.local` and
  `process/output/tasks/*/status.md`; a pack that needs a status file has it as a file of its own.
- **Conversation ids and providers (correction 9, now in code; the ledger line above on correction 9 no longer
  applies).** A stored id is continued only when no run record shows it came from another provider than the one
  assigned now. After a fresh run, `status.md` holds the id that run returned, or `none`. An id written by hand (no run
  record names it) is still sent as a resume request: when that fails, the session runs again with `--fresh`.

2026-11-30 (T-004, `gate` and `trace`). What the code does not say:

- **Policy in `core/gate`, reading in `tools/gate`.** `evaluateGate` takes the facts (record texts, existence of
  evidence files, input changes from git) and decides; it reads no file. A new check goes into `evaluateGate` with its
  fact added to `GateFacts`; the tool only gathers.
- **Absence before a step is `pending`, absence after it is `blocking`.** Whether a transition was taken comes from
  `pathAt(level)` over `TRANSITIONS`; `revise` stands at `built`. A defect present in a record (a bad evidence line, an
  input edit, a self-review) is a finding whatever the state: `open` before the transition it concerns, `blocking`
  after.
- **The run-to-review link is the sentence `run-role` writes** ("The role's final message was written, unchanged,
  to <path>."). Changing that sentence in `run-role` breaks the independence check: every review then reads
  "independence not shown". `placedRecord` in `core/gate` is the reader.
- **Reviews before T-007 go stale after a commit.** A session that sees `reviewed:review` blocking right after a
  builder commit, with the review listed under "Stale records", is seeing the `HEAD` baseline, not a missing review.
- The gate rewrites `verification/gate/<T>.md` and `trace` rewrites `verification/trace/<T>.md` at each run. Run them
  when a decision needs them; a copy left in the tree describes the tree of its run.

2026-11-30 (T-004 revise round 1, after R-T-004-1). What the code does not say:

- **The newest judging record decides.** `judged` in `core/gate` walks the records newest first by the number in
  the file name (numeric: 10 after 2). The first that names the current candidate decides. A session that adds a
  correction to a review does so as a new numbered record; the old one then counts for nothing.
- **`unknown` is never absence.** Any new check reads the facts it needs first. When one cannot be read, the result
  is `unknown`, the key goes into `unknown` for the bookkeeper, and no finding is made. Findings come only from
  readable facts. The test table "four format cases on every record the gate reads" takes a new record by adding one
  path to it.
- **A file under `input/` that a fixture commits and a test then rewrites is an edit under `input/`.** The gate
  reports it. Fixtures write human files (decisions, waivers) untracked, after the commit.

2026-11-30 (T-004 revise round 2, after R-T-004-2). What the code does not say:

- **A set gathered by a key has possible members.** In `core/gate`, a record whose selecting key cannot be read (an LLR
  with no readable `Task`, a run with no readable `Role`, a decision with no readable `Rules` that names the task) is
  listed `unknown` always. A check over every member is then `unknown` unless readable facts give a finding. A check
  for some member is decided by a readable member when one does it. A new check names which kind it is. The report of
  revise round 2 (`tasks/T-004/build-progress.md`) has the table of every such place.
- `orient` does not follow this rule yet (F-017): its packs drop records whose selecting key cannot be read.

2026-11-30 (T-007, the task's start commit). What the code does not say:

- **One baseline for three tools.** `candidateOfTask` in `tools/candidate` reads `status.md` itself and is the only
  way `run-role` (builder end, judging launch) and `gate` get a candidate; `orient`'s `diff` uses `resolveStartCommit`
  from the same module. A new tool that needs the candidate or the diff basis calls these, never `rev-parse HEAD`.
- **The ledger line above "Reviews before T-007 go stale after a commit" no longer applies** to a task with a
  `Start commit`. It still applies to a task without one (T-001…T-006): their baseline is `HEAD`, as before.
- **The line is written at launch, not at the end.** `run-role` writes `Start commit` after the locks are taken and
  before the run record and the provider call, so a builder that commits during its run does not move it. A dry run,
  a locked or an "already completed" request writes nothing. The write leaves `status.md` modified in the tree; the
  manager commits it with its records.
- **An unreadable value stops only the roles that judge.** `Start commit: zzz` (or a hex id the repository does not
  have) is never overwritten: a builder still runs and records no `Candidate`; a reviewer or verifier is not launched;
  `gate` lists `Start commit` unknown; `orient` delivers no diff. A session corrects or removes the line by hand —
  also the way to restart a task from another commit (after a rebase).
- **`view` and the lexmap hints still diff against `HEAD`** (F-018). After a builder commit they show less than the
  reviewer's pack.

2026-11-30 (T-007 round 2: the table reader, the test fixture). What the code does not say:

- **Tables are found by header cells.** `tableWithHeader(text, ['Role'])` matches the first `|` line whose first
  cells, trimmed and with inner spaces as one, equal those given; the table is the `|` lines after it. An editor that
  pads cells or widens the separator changes nothing. A new reader of a table in a human file uses it the same way.
- **Tests own their assignments.** A test that runs `run-role` writes `FIXTURE_ASSIGNMENTS` (`tools/test-fixtures`)
  after `init`. The owner's model names, in the template or in `process/input/`, never decide a test.

2026-11-30 (T-007 revise round 1: the empty Start commit line). What the code does not say:

- **`Start commit:` with nothing after the colon is not a header key.** `readHeader` (`core/record`) needs a space or a
  tab after the colon; without it the header ends at that line. `hasBlankStartCommitLine` (`core/task`) therefore reads
  the raw header lines. A new check on an empty value of any other key meets the same thing: `headerValue` cannot tell
  an empty line from an absent one.
- **An empty line is filled and said.** Every tool that falls back to `HEAD` for it begins its words with
  `BLANK_START_COMMIT`; a session that sees them knows the start commit was blanked, by hand or by an editor, and that
  the baseline is `HEAD` until the next builder run fills the line. The gate puts it under "## Warnings", which is
  neither a finding nor an unknown key.

2026-11-30 (T-010, the current candidate). What the code does not say:

- **Two candidates, two functions.** `candidateOfTask` (`tools/candidate`) is the working tree's candidate: `run-role`
  records it at a builder run's end, and nothing else uses it as the task's identity. `currentCandidateOfTask` is the
  task's current candidate: the newest finished builder run's (the rule is `newestFinishedBuilderCandidate` in
  `core/candidate`), or the tree's when no builder run has finished. `gate` and `run-role` (judging launch) call it.
  The T-007 line "`candidateOfTask` … is the only way `run-role` (builder end, judging launch) and `gate` get a
  candidate" no longer applies to the judging launch or the gate.
- **The tree is expected to move.** With one worktree and one task after another, every later task's build moves
  the tree of an earlier task: the moved-tree line is then normal and is not a reason to review again. It matters
  when the task's own work changed after its builder run (an edit outside a builder run); then the session runs the
  builder again, so that a run records the new candidate.
- **The builder records its candidate at the end of its run.** A manager edit of a file in `Files` after that is not
  in any candidate until the next builder run. A reviewer launched then reviews the tree (its diff, LLR-016) but is
  held to the recorded candidate, and both the context and the run record carry the moved-tree line.
- **A finished builder run without `Candidate` stops the judging roles.** The usual cause is an unreadable
  `Start commit` at the run's end. Fix the line, then run the builder again (`--again`); an older run's candidate is
  never used in its place.
- **Tasks from before `Start commit` (T-001 … T-006) stay stale** (F-021): their reviews name a `HEAD` baseline that
  is not the one their builder runs recorded, and T-003 has no builder run record. The gate on real records:
  `process/verification/outputs/T-010/live-gate.txt`.

2026-11-30 (T-013, the provider's own reason for a failure). What the code does not say:

- **The order of `error` in a failed run result (LLR-019).** Every adapter builds it as: a process error, then the
  provider's own stated reason, then the adapter's protocol complaint, then raw stderr, then `Unknown error`. A new
  adapter or a new stream event keeps that order. `run-role` and the run record show only the first line.
- **Codex's error items are warnings.** `item.completed` with `item.type: "error"` comes in successful runs too (the
  hook-trust notice, "Model metadata … not found"). Only `turn.failed` and top-level `error` events carry the reason.
  Their message is often the API's JSON body as text; the sentence is its `error.message`.
- **`Unknown error` after T-013** means the provider stated nothing on its stream or stderr. The raw log under
  `process/.local/logs/` is then the only place to look.

2026-11-30 (T-013 revise round, R-T-013-1). What the code does not say:

- **The provider's failure message is read from the whole stream, apart from the parse loop.** These functions
  are `codexProviderError`, `claudeProviderError` and `antigravityResultError`. A parser can stop early on a protocol
  complaint (a changed id, a line that is not JSON) and still carry the provider's reason. A new early return in a
  parser keeps that message: in Antigravity it goes through `early(…)`.

2026-11-30 (T-002 revise round, R-T-002-2). What the code does not say:

- **The installed command runs `dist/`, which git does not hold.** `npm install -g .` from the checkout links the
  global `asdlc` to `dist/cli/asdlc.js` in the checkout; `npm run build` must come first and again after every source
  change, or the command runs the old build (or is missing). There is no `prepare` script on purpose. The hashbang on
  line 1 of `src/cli/asdlc.ts` is what lets the link run directly; keep it the first line of that file.
- **The template is found next to the code.** `init` takes `template/` from `../../template` of its own module, so the
  installed command uses the checkout's template (npm links the folder; node resolves the real path).
- The proof of the installed command is a script, not a jest test: `process/verification/outputs/T-002/installed-command-r2.sh`
  (it builds and installs into a temporary prefix; slow and needs the npm cache).

2026-11-30 (T-008, possible members in the gate's acceptance check and in `orient`'s packs). What the code does not say:

- **`orient` reports, never delivers, a record whose selecting key cannot be read (LLR-021).** `gatherByKey`
  (`tools/orient`) returns the members and the possible members of the five keyed selectors (`llrs`, `design`,
  `summary`, `findings`, `decisions`). A possible member goes under "Not resolved" as "… gives no readable <key>; it
  may belong in this pack — not delivered (→ bookkeeper)". A session that sees the line has the bookkeeper fill the
  key, then orients again. A new keyed selector uses `gatherByKey`.
- **`run-role` does not pass "Not resolved" to the role.** A headless role sees only the delivered files. Until the
  manager decides LLR-021's open point, only a session that runs `asdlc orient` sees the possible members.
- **"Names the task" is one rule, `textNamesId` (`core/gate`).** The gate (decisions, waivers) and `orient`
  (decisions) use it; `T-9` is not named by `T-90`, `T-9:trace` or `T-9.1`.
- The ledger line of T-004 round 2 "`orient` does not follow this rule yet (F-017)" no longer applies.

2026-11-30 (T-008 revise round, after R-T-008-1). Corrections to the T-008 lines above:

- **`run-role` now passes "Not resolved" to the role.** The line above "`run-role` does not pass 'Not resolved' to the
  role" no longer applies. The task context ends with the pack's notices exactly as `orient` prints them
  (`renderNotResolved`, `tools/orient`), all kinds alike. They are text only: not a pack file, not in the accounting,
  not in the run record.
- **A new notice alone does not make a run new.** "Nothing has changed" still compares the accounting only. A session
  that knows a notice appeared or went away (a key damaged or filled) and gets "already completed" uses `--again`.

2026-11-30 (T-009, the run time limit, `asdlc stop`). What the code does not say:

- **The time limit is a notice, not a kill.** `run-role` gives the adapter no `timeout`; an adapter given none arms no
  deadline (the 5-min default is gone). Only the Claude stall watchdog (`RELAY_STALL_MINUTES`) still kills, and the run
  then ends `timeout`. A hung Codex, Antigravity or Copilot run goes on until a session runs `asdlc stop <runId>`.
- **The launch form of a run record is rewritten while the run goes on**, at the limit and at each lock renewal after
  it (a third of the lease). A reader of a record with no `Ended` line may see the past-limit paragraph change; the
  accounting block and the header do not change.
- **`asdlc stop` signals run-role, never the provider.** run-role holds the provider's process; the adapter stops it.
  A run-role started before T-009 does not handle SIGTERM: it dies, and its provider lives on (the T-003 correction 2
  line above still applies to it).
- **A stopped Codex, Antigravity or Copilot run can hang** while a command the provider started is still running
  (F-023). `stop` then says the lock is still held after 30 s; the session looks with `ps`.
- **Lock renewals in `run-role` may fail at the run's end**, when the release has moved the folder; they are dropped.

2026-11-30 (T-009 revise round 1, after R-T-009-1). Corrections to the T-009 lines above:

- **Lock renewals are no longer dropped.** The line above "Lock renewals in `run-role` may fail at the run's end … they
  are dropped" no longer applies. No renewal starts once the run is releasing, and those in flight are settled before
  the release. A renewal that fails while the run goes on is printed on run-role's standard error and kept in the
  finished record ("Lock renewal of <name> failed at …"). A session that sees it checks the lock with `lock status`:
  after one lease without a renewal, another run-role may take the lock while this run still goes on.
- **`asdlc stop` reports the record, not the release.** It sends nothing to a run whose record has `Ended`, and it exits
  0 only when the record then reads `cancelled`. "the run ended by itself before the stop took effect" means the
  provider had already returned: the run's own outcome stands.
- **The notice refresh writes `<runId>.md.new` beside the record and renames it.** A `.md.new` file left in `runs/`
  means run-role died between the two steps; it can be deleted.

2026-11-30 (T-009 revise round 2, after R-T-009-2). Corrections to the lines of revise round 1 above:

- **A failed renewal predicts no takeover.** The line above "after one lease without a renewal, another run-role may take
  the lock while this run still goes on" no longer applies: `takeLock` does not take an expired lock whose holder's
  process is alive (`expired-but-running`). The warning reads "Lock renewal of <name> failed at <time> (<reason>); the
  run goes on. See asdlc lock status <name>." The session reads `lock status` and decides.
- **`stop` words only what it read.** The phrase "the run ended by itself before the stop took effect" above is now
  "the record does not read cancelled: the run ended with its own outcome before the stop reached the provider". "SIGTERM
  was not sent: process N no longer exists (ESRCH)" means the run-role process ended between the check and the signal;
  the record lines after it say how far the run got.

2026-11-30 (T-009 revise round 3, after R-T-009-3). Correction to the line of revise round 2 above:

- **`stop` prints the recorded outcome as it reads.** The phrase "the record does not read cancelled: the run ended with
  its own outcome before the stop reached the provider" quoted above is gone: for any outcome other than `cancelled`,
  `stop` prints `Outcome: <outcome>` and exits 1. A `failed` run may still have been stopped (an adapter that stopped its
  provider and then failed to write its log returns an error, which run-role records as `failed`); the session reads the
  run record's notes and the raw log to tell.

2026-12-01 (T-020, the gate reads `…/name.txt`). What the code does not say:

- **One pattern reads every short form of a stored output's name.** `BARE_TXT` (`core/gate`) takes a backticked
  `name.txt`, bare or after exactly `…/` or `.../`, as `outputs/<T>/name.txt` (LLR-025). A new short form goes into that
  pattern, so the tool's existence lookup (`reportEvidencePaths`) and the line check (`lineEvidence`) stay one reader.
  A folder after the prefix (`…/sub/name.txt`) and other extensions are not read.

2026-12-01 (T-021, a claim's block, `outputs/<T>/name.txt`). What the code does not say:

- **A claim is read in its block, not its line (LLR-028).** `claimBlock` (`core/gate`, not exported) gives the block
  of the line with the word: a table row or a heading alone, else its list item or paragraph (sub-items included).
  A table row never borrows a neighbour's output. Two claims in one block share its outputs; that is accepted.
- **`outputs/<folder>/name.txt` is the third short form, in `BARE_TXT`.** Its folder is read as written (it may be
  another task's); the other two short forms read under the gated task's folder. The T-020 line above still holds:
  one pattern for every short form.
- **The gate matches the word, not a claim.** A report that writes the word in prose (not as a claim) gets a line
  finding; T-021's own report has two. Writing the label only on real claims avoids it.

2026-12-01 (T-023, `depgraph` and the dependency slice). What the code does not say:

- **Two module rules, on purpose for now.** `graphModuleOf` (`core/depgraph`) is the directory that holds a file;
  `moduleOf` (`tools/orient`) is the first path segment and still names the ledger and failure-modes files (task.md of
  T-023, F-029 point 1). Do not merge them without the owner's answer; T-030 is where it is settled.
- **Policy in `core/depgraph`, reading in `tools/depgraph`**, as for the gate. `typescript` is loaded only by
  `tools/depgraph`, on first use, and is a run-time dependency (`package.json`, DDD-001 D-1). A new import form goes
  into `importFactsOf`; a specifier is literal only as a plain string literal, anything else is `null` and reported.
- **The `depslice` row is not part of a builder's "same request"** (`accountingInputs`, `core/run-record`). After a
  builder run the slice usually changed; the same command still reports "already completed". A session that wants a
  builder to see a changed graph uses `--again`.
- **`depgraph` lists files with `git ls-files --cached --others --exclude-standard`.** A file deleted in the working
  tree but still in the index is listed as "could not be read (ENOENT…)" and makes the output incomplete until the
  deletion is staged or committed.

2026-12-01 (T-023 revise round 1, after R-T-023-1). Corrections to the T-023 lines above:

- **The `depslice` exception is the builder's only.** The line above "The `depslice` row is not part of a builder's
  'same request'" stays true, and only for a builder: `accountingInputs` compares the row for every other role. When
  the left-out row changed, `run-role`'s notice says "… the same pack apart from its dependency slice …"; a session
  that wants the builder to see the new graph uses `--again`.
- **`depgraph` answers only at a repository root.** Given a subdirectory (`--root src/core`) it says "is not the root
  of its git repository" and lists nothing. It reads a listed file only through a real path inside the repository; a
  symbolic link that leaves it is listed as not read, and the output is then incomplete.

2026-12-01 (T-023 revise round 2, after R-T-023-2). What the code does not say:

- **A path is outside the repository by its components, not its text.** `inside` (`tools/depgraph`) rejects an
  absolute relative path or one whose first component is `..`; `..shared/x.ts` is inside. `orient`'s `within`
  (`tools/orient`, line 52) still tests the text prefix `..` and would refuse such a file; it was not changed here.
- **Git's output keeps its spaces.** Only the line end is cut from `git rev-parse --show-toplevel`; a root that cannot
  be resolved is reported as that, before git is called.

2026-12-01 (T-024 specify, the `level` LLRs). What the next session must know before it builds:

- **Two path readings on purpose.** `level` reads `Files` as LLR-035 does, except that a file path names a module only
  when it is a non-test source file (LLR-036); `orient`'s `depslice` keeps LLR-035 unchanged. Do not merge them
  without changing one of the two LLRs.
- **The gate check needs the graph.** LLR-040 makes every gate run read the dependency graph (parse every source
  file). The gate's fixture proposes D (one file nothing imports), so the existing gate tests should not change.
- **The check will give real findings** on T-006, T-013, T-020, T-021 (F-030 point 4). A session that sees
  `T-<n>:level` after T-024 lands is seeing that, not a regression.

2026-12-01 (T-024 specify round 2, after V-req-T-024-1). Corrections to the T-024 lines above:

- **The check gives no live finding.** The line above "The check will give real findings on T-006, T-013, T-020,
  T-021" no longer applies: DEC-019 lowers T-013, T-020, T-021 to C and T-006 is at B. The defect is shown only by
  the unit fixture.
- **A new module counts before it exists, a directory does not foresee one.** A file path in `Files` names its
  directory's module even when that directory is new (LLR-036 correction); a directory path names what is below it
  when the tool runs. A gate run after the build sees what the builder wrote.
- **Severity is a lower bound** ("at least X", exact only for A) until the owner approves an entry form (F-031).

2026-12-01 (T-025 specify, the `impact` LLRs). What the next session must know before it designs and builds:

- **`impact` reads the change, `level` reads the scope.** LLR-041 takes the files changed since the task's start
  commit (the reviewer's diff basis), minus `process/output/`, `process/verification/`, `process/.local/`; LLR-036
  (T-024) reads `Files`. Do not merge the two readings: one judges before the build, the other after it.
- **Item ids are the gate's contract.** The gate (LLR-045) checks the deciding review against the `I-<n>` lines of
  the impact file that names the current candidate. Rerunning `asdlc impact` for the same candidate after a review can
  renumber the items (a finding opened, a hint row moved); a session that does so runs the reviewer again.
- **No test file imports `src/core/gate.ts` directly** (`specify-baseline.txt` §6): a test item found by direct
  imports only would miss `src/tools/gate.test.ts`. That is why LLR-042 follows source imports to the changed file.
- **The check will report thirteen accepted tasks** (F-032 point 1). A session that sees `T-<n>:impact set` on an
  accepted task after T-025 lands is seeing that, not a regression.

2026-12-01 (T-025 specify round 2, after V-req-T-025-1). Corrections to the T-025 lines above:

- **The impact file is rewritten at every reviewer launch** (LLR-044 correction). The line above "Rerunning `asdlc
  impact` for the same candidate after a review can renumber the items … a session that does so runs the reviewer
  again" still holds, and a reviewer launch is now such a rerun. The gate says when the file differs from the one the
  deciding review's run read (LLR-045 consequence); a session that sees those words runs the reviewer again.
- **A candidate does not identify an impact set.** It covers `Files`; the impact set reads the whole change, the
  graph, the findings and the index. Never skip recomputation because the `Candidate` line matches.

2026-12-01 (T-025 specify round 3, after V-req-T-025-2). Correction to the T-025 round 2 lines above:

- **A review judged on another impact file is `unknown`.** The round 2 line "The gate says when the file differs from
  the one the deciding review's run read" stands, and the check is then `unknown`, not `pass` (LLR-045, correction).
  A session that sees "read another impact file" or "was given no impact set" runs the reviewer again.
- **An empty change still has items.** The hint item always, and a finding naming the task, or a test whose link is
  unknown (LLR-041, correction). `Items: 0` comes only when the lexmap index is unavailable as well.

2026-12-01 (T-025 implement, `impact`). What the code does not say:

- **Policy in `core/impact`, reading in `tools/impact`**, as for the gate and depgraph. The file's reader
  (`readImpactFile`) is in `core/impact` beside the writer; the gate and `orient` use it. `core/gate` and `core/impact`
  import each other (`textNamesId` one way, `readImpactFile` the other); both use only functions at call time.
- **An item line is `- **I-n** — …` at the start of a line.** The gate counts those lines against `Items`; a hint row or
  any other text that began that way would make the check `unknown`. `core/impact` writes nothing else in that form.
- **`impact` reads test files, `depgraph` does not.** `readSourceFacts` lists them (`testFiles`); `readTestFacts` reads
  and parses them. `depgraph`'s output and counts are unchanged.
- **A deletion only in the working tree is not a deleted module.** `git ls-files --cached` still lists the file, so the
  graph keeps its module (as unreadable). The impact set shows the module as touched with its dependents until the
  deletion is staged or committed (T-023 line on `ls-files`).
- **`readCandidateChanges` keeps git's rename detection unless it is told `renames: false`.** Only `impact` turns it off;
  `asdlc lexmap` and the viewer still name a moved file by its new path only.
- **The hints index still holds the run records** (F-033 open): a reviewer's own records can move the hint rows.

2026-12-01 (T-025 revise round 1, after R-T-025-1). Corrections to the T-025 implement lines above:

- **No import cycle any more.** The implement line "`core/gate` and `core/impact` import each other" no longer applies:
  `textNamesId` is in `core/record`; only `core/gate` imports `core/impact`.
- **The hints index leaves out the run records and `status.md`.** The implement line "The hints index still holds the run
  records (F-033 open)" no longer applies.
- **Absence is only `ENOENT` or `ENOTDIR`.** `tools/impact`, `tools/gate` (impact file) and `orient`'s `impact` selector
  treat any other read error as "could not be read", with the reason. A new reader in these tools follows the same rule.
- **`impact` reads through real paths and writes only into its own folder.** A linked `process/verification/trace` or
  impact file makes `asdlc impact` exit 2 and `run-role` record "Impact set: not written: …"; the reviewer is then
  launched with whatever file is there, and `orient` says whether it is current.
- **`run-role` takes a new reviewer run's lock before writing the impact file.** A held lock gives "locked … the impact
  set is not written"; after one lease the same command runs.

2026-12-01 (T-025 revise round 2, after R-T-025-2). Correction to the revise round 1 lines above:

- **A refused impact write stops the reviewer launch.** The round 1 line "the reviewer is then launched with whatever file
  is there, and `orient` says whether it is current" no longer applies: `run-role` reports "the impact set could not be
  refreshed (…), so no reviewer is launched". A session that sees it removes the link or the cause, then runs the same
  command. Links placed in the repository are F-034's class, not yet handled in every reader.

2026-12-01 (T-024 specify round 3, after DEC-020 and DEC-021). Correction to the T-024 round 2 lines above:

- **Severity is exact when every heading section has one.** The round 2 line "Severity is a lower bound … until the
  owner approves an entry form (F-031)" no longer applies: DEC-020 gives the form (a failure mode opens with `##` or
  deeper). A nested heading opens a section of its own; one without a `Severity` line makes the result "at least" and
  is named in the output.

2026-12-01 (T-024 specify round 4, after V-req-T-024-2). What the next session must know before it builds:

- **Rule 1 matches both ways.** A `Files` path and an `irreversible:` item match when either lies at or below the other
  (LLR-038, round 4): `Files: src/` is A when an item lies under `src/`. The template's `- (paths)` placeholder is not
  a path; without that, `Files: .` would be A in every fresh repository.

2026-12-01 (T-024 design, DDD-003). What the next session must know before it builds:

- **`level` reuses three private helpers by exporting them:** `normalize` of `core/depgraph` as `foldPath` (D-3),
  a line-preserving fence reader in `core/record` under `withoutFences` (D-5), and `readInside` of `tools/impact` with an
  optional `within` folder (D-6). Each keeps its old behavior; the tests named in DDD-003 "Preservation" are the check.

2026-12-01 (T-024 implement, `level` and the gate's `level` check). What the code does not say:

- **Policy in `core/level`, reading in `tools/level`**, as for gate, depgraph and impact. The gate calls the same
  `proposeLevel` and `compareLevel` on `GateFacts.level`, which is required: a new caller of `evaluateGate` must gather
  it with `gatherLevelInput` (B-T-024-1).
- **Every gate run now reads and parses every source file** (`readSourceFacts`). On this repository a gate run takes
  1–2 s including tsx start (`process/verification/outputs/T-024/live-gate.txt`).
- **`linesOutsideFences` (`core/record`) is the one fence rule**; `withoutFences` is built on it. A new reader that must
  skip fenced code and name line numbers uses it.
- **The template's `- (paths)` is skipped as a placeholder** in `levels.md`; any parenthesised list item is.
- **A failure-modes file is read only inside `process/input/failure-modes/`** (`readInside` with `within`); a link to
  another folder is reported as not read, and the module's severity is then unknown ("at least" the reach level).

2026-12-01 (T-024 revise round 1, after R-T-024-1). What the code does not say:

- **`linesOutsideFences` gives lines without their line end.** A new reader that matches line patterns with `$` uses it;
  in JavaScript `.` does not match `\r`, so a CRLF file read through `split('\n')` alone fails every `(.*)$` pattern.
- **`gatherLevelInput(root, task)` reads `task.md` and the decisions itself**; the gate's own `decisions` and task
  record are not what the `level` check uses. A failed read there is unread data in `LevelInput`, never absence.
- **The comparison always carries its possible decisions**; the gate lists them as unknown keys even when the check passes.

2026-12-01 (T-024 revise round 2, after R-T-024-2). What the code does not say:

- **A lowering is granted only by `level <T> = <L>`;** anything else that mentions `level` and the task id is a possible
  decision and makes "no decision lowers it" unknown. A session that sees a possible decision listed fixes its `Rules`
  line (the owner's file) or confirms it does not apply.
- **`Rules: unknown` reads as an unread key**, as for any key a tool writes `unknown` for.

2026-12-01 (T-035 specify, the reviewer's diff in `Files`). What the next session must know before it builds:

- **The diff and the impact set read two different changes, on purpose.** After T-035, `orient`'s `diff` holds only
  the changes in `Files` (LLR-046); `impact` still lists every changed file (LLR-041). A change outside the scope is
  seen by name in the impact set, not by content in the diff. At level D the reviewer has no impact set.
- **One scope rule.** Both halves of the diff use `inFilesScope` (`core/candidate`); the untracked filter in
  `tools/orient` (line 180) duplicates it inline today. A `Files` path never reaches git as a pattern.
- **The T-003 round 2 line "The diff is the whole tracked diff minus …" will apply only to a task with no path in
  `Files`** once T-035 is built.

2026-12-01 (T-035 implement, the reviewer's diff in `Files`). What the code does not say:

- **The specify line "the untracked filter … duplicates it inline today" no longer applies.** Both halves of `orient`'s
  `diff` use `inFilesScope`. The tracked half gives git only names git itself listed (`trackedDiffInFiles`), as
  `:(literal)` pathspecs. A new caller that limits a git command to `Files` does the same. Never pass a `Files` path to
  git: git reads it as a glob, and refuses it (exit 128) when it lies outside the repository.
- **An empty name list never reaches git.** `git diff <basis> --` with no pathspec is the whole tree.
- **Both halves leave out every task's `status.md`.** The tracked half does it with a glob pathspec, the untracked half
  with `TASK_STATUS_FILE`. A change to one of the two needs the same change to the other.
- **A wide `Files` still carries other tasks' work.** T-024's reviewer diff (`Files: src/`) holds every change under
  `src/` since its start commit, including T-025's and, until T-035 is committed, T-035's own (`live-orient-T-024.txt`).
- **The fallback line is a notice.** "task.md gives no path in Files: …" appears under "Not resolved", and `run-role`
  passes it to the role. A session that sees it either gives the task a `Files` line or accepts a whole-repository
  diff.

2026-12-01 (T-036 specify, the reviewer's `diff` item becomes commands). What the next session must know before it designs and builds:

- **The `diff` item's bytes are what makes a moved reviewer request new.** `run-role`'s "same request" compares the
  accounting rows. For a reviewer, only the `diff` row changes when the tree changes after the builder run (the
  candidate stays the builder's). A commands-only item would turn that case into "already completed". LLR-047 keeps a
  change digest in the item for that reason. Do not drop it without changing `run-role`'s comparison.
- **Never give git a list of exclusions alone.** `git diff <basis> -- ':(exclude)…'` is the whole tree minus the
  exclusions. The item is printed only when the change is not empty, so at least one `Files` path is in the list.
- **`:(literal)` is `inFilesScope` except for case.** On macOS (`core.ignorecase=true`), `ls-files --others` lists a
  wrongly cased `Files` path; `git diff` does not (`process/verification/outputs/T-036/specify-baseline.txt` §4).

2026-12-01 (T-036 design, DDD-005). What the next session must know before it builds:

- **Two "outside the repository" rules are in `tools/orient`.** `within` (text prefix, refuses the root itself) guards
  file reads. `inside` from `tools/depgraph` (by components) decides which `Files` paths go into the `diff` commands
  (D-2). Do not swap them: `within` would call `Files: .` outside.
- **The tests read the change through the item's commands** (D-4). The helpers `diffOf` and `reviewerDiff` run the
  two printed lines with `sh -c`. A change to the item's line prefixes (`git -c core.quotePath=false diff ` /
  `ls-files `) needs the same change in both helpers.

2026-12-01 (T-036 implement, the reviewer's `diff` item is commands). What the code does not say:

- **The DDD-005 design line on two "outside" rules no longer applies.** The `diff` commands do not use `inside` from
  `tools/depgraph`. They leave out a `Files` path by its spelling (`leftOutOfCommands`: absolute, or first component
  `..`), because git refuses `../repo/x` even when it resolves back inside (B-T-036-1). `within` still guards file
  reads.
- **The change text is still read in full.** `orient` builds it as before T-036 for the empty decision and the
  `Change digest` line, and does not deliver it. A wide `Files` still costs the git calls; it no longer costs context.
- **A test reads the change the way a reviewer does**: `readThroughCommands` in `orientation.test.ts` and
  `start-commit.test.ts` runs the item's two lines with `sh -c`. A reviewer context in a `run-role` test holds the
  item, so the same helper works on `stdinOf(…)`.

2026-12-01 (T-026 specify, independence at B and A). What the next session must know before it designs and builds:

- **The model is the run record's, not the review's.** LLR-048 compares the placing run record's `Model` with the
  `Model` of every builder run of the task (any purpose), without the provider and without case. The review's
  `Reviewer` line is not read (F-038 point 2).
- **A readable model decides before an unreadable conversation.** The same-model finding comes before the existing
  `unknown` for a placing run whose `Role` or `Conversation` cannot be read; a self-review still comes first.
- **`assignments.md` gives only a warning** (LLR-050), before a review exists, from the `Default` column. It never
  changes the check's result.
- **The human owner at A waits for the owner's answer** (F-038 point 1). LLR-049 is written to the recommended form
  `Rules: gate <T> human review approved`.

2026-12-01 (T-026 specify round 2, after V-req-T-026-1). Corrections to the T-026 specify lines above:

- **The human owner form is settled.** The line "The human owner at A waits for the owner's answer (F-038 point 1)" no
  longer applies: the manager's disposition in task.md takes `Rules: gate <T> human review approved`.
- **`assignments.md` gives a warning or an unknown entry, never silence** (LLR-050 correction). Before an approved
  deciding review at B and A, an absent or unassigned reviewer cell lists `process/input/assignments.md` / `reviewer
  (Default column)`; a builder run without `Model` lists that run. Neither changes a check's result.
- **Independence judges `judged`'s decider only.** An older approval of the current candidate after a newer `revise`
  is never judged (LLR-048 correction); `approved` in `core/gate` already gives this.

2026-12-01 (T-026 design, DDD-006). What the next session must know before it builds:

- **The gate fixture gave builder and reviewer the same model `m`.** DDD-006 D-5 gives the reviewer `n`. A new test
  that writes its own reviewer run on `m` at B or A is a same-model review, not a passing task.
- **`GateFacts.assignments` is required** (D-1), as `level` is: a new builder of `GateFacts` reads `assignments.md`.
- **The independence branch returns halves and calls `check` once** (D-3); at A the owner half is evaluated also when no
  run placed the review.

2026-12-01 (T-026 implement, independence at B and A). What the code does not say:

- **At B and A the pass detail names the reviewer's model** ("…; model <m>, used by no builder run of <T>"). At C it
  is unchanged. A session that reads a B gate file sees which model reviewed the task.
- **The owner half at A is a second half of one check, not a check of its own.** Its finding id is
  `<T>:independence:human owner`; a waiver of the reviewer half's finding does not clear it, and the decision
  `gate <T> human review approved` does not clear the reviewer half's.
- **`assignments.md` is read on every gate run.** The gate lists it as unknown (`reviewer (Default column)`) only at
  B or A, and only before an approved deciding review exists. A fresh repository whose template table has no reviewer
  pair will see that entry on every B task in progress.

2026-12-01 (T-026 implement, correction to the line above). The words "A fresh repository whose template table has no
reviewer pair will see that entry on every B task in progress" are wrong: `template/process/input/assignments.md`
line 14 names `codex / gpt-6.1-sol` for the reviewer. The entry appears only where the owner removed or emptied that
cell, or removed the file.

2026-12-01 (T-026 revise round 1, after R-T-026-1). What the code does not say:

- **A run file that cannot be read is a fact, `GateFacts.unreadableRuns`.** `readRecords` (`tools/gate`) keeps it;
  `records` drops it, as before, for every other folder. At B and A it makes independence `unknown` and is listed as
  `(file could not be read)`. At C it is not read.
- **At B and A, `unknown` is no value** for `Role` (`roleAt`) and for the owner half's `Rules` (`rulesOf`). At C, and
  in `acceptance`, the word is still taken as a value (F-039).
- **No builder run at all is `unknown` at B and A**, never `pass`. A level-B task reviewed before any builder run
  record exists cannot pass independence.

2026-12-01 (T-026 revise round 2, after R-T-026-2). What the code does not say:

- **At B and A, "independence not shown" needs every run file read.** A run file that cannot be read may be the one
  that placed the review, so the check is then `unknown`. A session that sees "could not be read and may have"
  repairs the file's permissions (or the bookkeeper the record), then reruns the gate.

2026-12-01 (T-027 specify, the trace at B and A). What the next session must know before it designs and builds:

- **Two granularities on purpose.** Forward links (LLR → code, LLR → test) are file-level, as LLR-011's; the reverse
  direction reads test cases (jest `it`/`test` with their enclosing `describe` titles), because one test file holds
  many tasks' tests (LLR-052). A test case linked to any existing requirement is not "a test with no requirement".
- **`textNamesId` does not see "T-026" in "R-T-026-1".** Review-correction comments do not name the task; a changed
  file that names its task only that way is listed as derived (`specify-baseline.txt` §6).
- **The `DERIVED` flag is a capital whole word, not `textNamesId`**, which refuses "DERIVED:" (LLR-052).
- **The reverse direction is a finding at A only;** at B it is listed (LLR-053, point 1 of the specify report).

2026-12-01 (T-027 specify round 2, after V-req-T-027-1). What the next session must know before it designs and builds:

- **The rule of absence (LLR-051 correction).** Every "no …" the trace writes, and every gate finding that states an
  absence, needs every fact that could give the link to be read; otherwise `unknown`, naming the facts not read. A
  possible member makes an HLR's step unknown only when its `Parent` names that HLR or cannot be read. LLR → test keeps
  LLR-011's rule (C unchanged).

2026-12-01 (T-027 design, DDD-007). What the next session must know before it builds:

- **The passing gate fixture must be B-ready** (D-6): `src/a.ts` is rewritten after the fixture's commit to name
  LLR-901, and the test case's title names LLR-901. Without that, every one of the 30 B/A `setStatus` tests in
  `src/tools/gate.test.ts` gets `trace:nocode:LLR-901` (and at A `trace:test:…`).
- **`typescript` stays loaded only by `tools/depgraph`** (D-4): `tools/trace` uses its exported parse helper.
- **A shell probe in this repository runs under bash**: zsh does not split an unquoted `$files` into words, and a loop
  over it reads one name (design-probe.txt, run note).

2026-12-01 (T-027 implement, the trace at B and A). What the code does not say:

- **Policy in `core/trace`, reading in `tools/trace`**; `core/gate` calls `depthTraceOf` for the check and `traceFileOf`
  for `asdlc trace`. The level-C code (`traceLinks`, `renderTrace`, the C block of the check) is unchanged; at B and A
  the LLR → test step is `traceLinks`' `\b` link, every other step `textNamesId` (two rules on purpose, task.md).
- **`textNamesId` does not take `LLR-nnn:`** (F-040). A comment or a `describe` title that names an id only with a colon
  after it links nothing at B: T-035's LLR-046 reads `no code`, and test cases under `describe('LLR-nnn: …')` are listed
  as tests with no requirement. A session that sees `trace:nocode` on an accepted task reads F-040 first.
- **`passingTask` in `src/tools/gate.test.ts` takes `committed` and `change`**: files written before the fixture's commit,
  and changes (a `null` deletes) made after it and before the candidate is computed. A test that edits `src/` after the
  candidate makes the review stale; use `change` instead.
- **The flag is the word anywhere in a code item.** `src/core/trace.ts` itself reads "flagged derived" (F-040 point 3).

2026-12-01 (T-027 revise round, the disposition of F-040). Corrections to the T-027 implement lines above:

- **`textNamesId` takes `<id>: `.** The implement line "`textNamesId` does not take `LLR-nnn:` (F-040)" no longer
  applies: an id followed by `:` is named when white space or the end of the text follows the colon; `T-9:trace` (a
  finding id) still names nothing. The T-008 line "`T-9` is not named by … `T-9:trace` …" still holds.
- **At B and A every step of the trace uses `textNamesId`,** the LLR → test step included (`testLinksOf`, `core/gate`).
  The implement line "at B and A the LLR → test step is `traceLinks`' `\b` link" no longer applies. At C the link is
  still `traceLinks`' (`\b<id>\b`): a test file that names an LLR only inside `R-LLR-901-1` is linked at C, not at B.
- **A change to `textNamesId` is measured on the whole repository:** the gate of every task before and after, compared
  by exit, finding ids and trace result (`process/verification/outputs/T-027/revise-gate-compare.txt`), and old against
  new over every decision, waiver and finding file × task id (`revise-names-diff.txt`). A later change does the same.

2026-12-01 (T-027 revise round 2, after R-T-027-1). Corrections to the T-027 lines above:

- **At B and A the trace reads its own inputs.** `core/trace` chooses the task's LLRs from `TraceDepthFacts.llrRecords`
  (every LLR file read; `Task` absent or `unknown` → possible member; a readable `Task` naming the task by `textNamesId`
  → member) and reads `Tests` itself (`unknown` is an unread key). `GateFacts.llrs`, `unassignedLlrs` and `tests` serve
  the C path and the spec check only. `traceLinks` is never called at B and A.
- **A test file is read once, by `repoPath`** (`TraceDepthFacts.testFiles`: text, absent, or unreadable with its reason).
  Only a confirmed absence is `trace:missing`. A changed source that cannot be read makes the B/A check `unknown` and is
  not counted as derived.
- **The B/A id of an LLR file is its whole name without `.md`** (`LLR-048-sub`); at C it is still the leading `LLR-<n>`
  (`llrIdOf`, `core/gate`).
- **At C an LLR file name with a regular-expression character still throws** in `traceLinks` (unescaped `\b<id>\b`);
  C is kept as it was. A session that sees a `SyntaxError` from `asdlc trace` at C on such a name knows where it comes from.

2026-12-01 (T-027 revise round 3, after R-T-027-2). What the code does not say:

- **At B and A `GateFacts.tests` is empty.** `tools/gate` asks `depthLevelOf` (`core/gate`) first and then does not read
  the `Tests` texts; only the C path reads them. A new B/A check that wants a test file's text reads
  `traceDepth.testFiles`, never `tests`.
- **`testsListedAtDepth` (`core/trace`) is the one B/A reading of `Tests`**, applied by the tool before it opens a file
  and by the policy; `insideRepository` keeps an absolute or `../` path out of `readInside` (which joins it to the root).
