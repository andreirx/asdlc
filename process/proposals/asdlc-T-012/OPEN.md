# T-012 — open questions for the owner

Gaps and contradictions between the sources. None is settled inside a draft: where two sources differ, the drafts
carry only the part on which the sources agree, and the question is here. The numbers of round 1 are kept; items 18
to 20 are new in round 2.

1. **The title of invariant 9.** HLR-000 §6.9 still reads "Context has a budget. each role pack reports its size."
   The owner removed the budget (`human-2026-11-29-21-27.txt`). HLR-004 carries "each role pack reports its size;
   there is no context budget". Is that the whole of the invariant now?

2. **Append-only and `status.md`.** §6.8 says records are append-only, with no exception. §5 gives `status.md` the
   state, the lock, the conversation ids and timestamps, which must change. No human source says that `status.md`
   is the exception. HLR-019 states §6.8 as written. Does the owner want the exception in the requirement?

3. **"Every tool is idempotent."** §6.12 says it and does not say what it means for a tool that starts a new run
   each time it is asked (`run-role`). The earlier draft defined it ("the same arguments after an interruption yield
   the same files; a new run is a new request"); that definition is from a finding, not from the owner. The owner
   also ruled that we do not handle all possible combinations (`human-2026-11-30-15-32.txt`). HLR-002 keeps the
   brief's sentence. Which meaning does the owner want, if any beyond "a stopped run restarts from files"?

4. **The human gate at merge, and the manager's own decisions.** The table of §10 gives level C a human gate at
   merge, and §6.11 makes a task wait for a human gate its level requires; DEC-002 keeps the owner's merge gate on
   every task of asdlc. On the merge of T-007 (level C) the owner said the manager should have approved it and not
   asked about such a trivial decision (`human-2026-11-30-17-52.txt`). HLR-006 carries the table. No draft carries
   the statement of 17-52, because its reach into the merge gate is not stated. Which decisions does the manager
   take by itself, and is a merge at level C ever one of them?

5. **Role timeouts: two sets of values in two places.** §9 lists the role timeouts among the parameters of
   `PROCESS.md`: 20 minutes, and 120. `process/input/assignments.md` says 30 minutes per run, and 120 for tasks with
   long proofs; the owner confirms the 30 (`human-2026-11-30-17-44.txt`). `process/input/levels.md` names 20 and
   120. The sources agree on 120 for the long limit and differ on the ordinary one and on the file. HLR-030 says
   that there are two limits, that they are parameters, and that the longer one is 120 minutes. Which value is the ordinary limit, and which file
   holds the limits?

6. **"Keep the watchdog."** `human-2026-11-30-17-48.txt` keeps a watchdog that no source in `process/input/`
   describes (the T-009 task record says: a provider that printed nothing for 15 minutes is stopped). HLR-030 says
   only "the watchdog is kept". Does the owner want its behaviour stated in the requirement?

7. **What a candidate is made of.** HLR-031 carries what the inputs state: a task has a start commit, the
   reviewer's diff and the candidate's baseline start there (DEC-001), and a task's candidate is the one its newest
   builder run recorded (`human-2026-11-30-17-48.txt`, DEC-003). No input states what the identity of a candidate
   is computed from, or that a review or a verification is valid only for the candidate it names; those are in
   findings F-010, F-011 and F-020 and in `PROCESS.md`. Does the owner want them as a requirement?

8. **The manager writes under `process/input/`, and the gate reports an agent change there.** §6.3 and §14.6 stand
   beside the rule that the manager stores the human's words (`human-2026-11-30-09-25.txt`). HLR-003 states both and
   gives no exception to the gate finding. For a correction the owner stated and the manager made, the owner signed
   waiver W-001, which clears one finding on one commit. Should the manager's storing of the human's words, and a
   correction the human states, be outside the gate finding by rule, or stay a matter for a waiver each time?

9. **The procedure (test, install, cleanup).** The brief gives `procedure.md` one layout line and says that an
   irreversible action waits for a human. The earlier draft HLR-013 said more (who runs each phase, that an install
   of class irreversible is never run by a tool); the file `process/input/procedure.md` says similar things, but it
   is still the template's skeleton. No draft carries a requirement for the procedure. Does the owner want one?

10. **The viewer.** The sources say only "the read-only viewer, carried over" and that it ships in version one.
    HLR-032 carries exactly that. If the viewer has behaviour the owner wants accepted, it needs words from the
    owner.

11. **Rulings on one review.** Some short statements dispose of the items of one review
    (`human-2026-11-30-15-13.txt`, `-15-34.txt` items 3, 4, 5 and 8, `-17-02.txt`). They are not carried, because
    the lists they answer are not in `process/input/` and the answers state no rule by themselves. If one of them
    was meant as a standing rule, the owner names it. (The warning of `-17-39.txt` is carried, in HLR-031.)

12. **"No model calls" and `run-role`.** §5 says the tools make no model calls; §12 lists `run-role`, which
    launches a role on a provider. HLR-020 keeps the brief's words and does not say how the two fit.

13. **Drafts with no stated need.** §1 says every rule must name the failure it prevents, and the folder's README
    asks each HLR for the need it serves. The sources state a need for HLR-001, 002, 003, 004, 005, 014, 018 and
    027; the need in HLR-038 is from finding F-016, which the owner's statement refers to. For the others the sources give the rule and not, in their own words, the failure it prevents; no need was
    invented. The owner adds one or accepts the draft without.

14. **Acceptance written for this split.** The brief gives acceptance only in §14 and in the planted suite. The
    acceptance of HLR-002, 003, 005, 011, 021 and 022 is from there. In every other draft the acceptance restates
    the draft's own rule as something a reader can observe; it is meant to ask for nothing more than the rule. The
    owner may want other oracles.

15. **The comments in the layout tree.** Closed in round 2: the tree in HLR-021 now holds the paths, and names the
    draft that owns the rule for a path instead of repeating the rule.

16. **HLR-000 after adoption.** No source says what becomes of `HLR-000-asdlc.md` once the drafts are adopted:
    kept as history with the new files governing, or withdrawn. Tasks name `HLR: HLR-000` today.

17. **Challenge and rebuttal at level B.** §16 says they are an exit criterion of `designed` at B and A; the table
    of §10 says at B "yes, when the note lists decisions". Both agree that level B has them when the note lists
    decisions; they differ when it lists none. The cell in HLR-006 reads "yes, at the least when the note lists
    decisions", which is true under both. Which one is meant?

18. **What a verifier receives.** §6.6 says a reviewer or verifier receives the diff, the requirements and the
    test report. The table of §7 gives the requirements verifier the HLRs and the task's LLRs and says it never sees
    code; it gives the trace and coverage verifiers the trace or coverage output, the requirements and the tests;
    it gives the challenger the design note. A diff with code cannot go to a verifier that never sees code. HLR-004
    carries the table of §7 as written; HLR-007 carries only the part of §6.6 that nothing contradicts (no
    transcript, no reasoning of the builder). Does §6.6's list apply to the reviewer only?

19. **A lock that is older than the expiry while its role still runs.** §11 says stale locks expire, and §9 gives
    the expiry 3 hours. The owner ruled that a run past its time limit is not killed (`human-2026-11-30-17-44.txt`)
    and that roles work one at a time in a worktree (`human-2026-11-30-15-40.txt`). No source says whether a lock is
    stale by its age alone, or only when its agent is gone. HLR-037 says "stale locks expire" and no more.

20. **`.obsidian`.** `human-2026-11-30-17-39.txt` also says "ignore .obsidian". It is read as an instruction about
    one folder in this repository and is not carried. If the owner meant a rule for the product (for example: the
    tools ignore such folders in a target repository), it needs the owner's words.
