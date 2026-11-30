# T-012 — open questions for the owner

Gaps and contradictions between the sources. None is settled inside a draft: each draft states what the sources
state, and the question is here.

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
   merge, and §6.11 makes a task wait for a human gate its level requires. On the merge of T-007 (level C) the owner
   said the manager should have approved it and not asked about such a trivial decision
   (`human-2026-11-30-17-52.txt`). HLR-006 carries the table; HLR-023 carries "a trivial decision is the manager's to
   take". Which merges at level C (or under DEC-002) does the manager approve by itself, and what makes a decision
   trivial?

5. **Role timeouts: two values in two places.** §9 lists the role timeouts among the parameters of `PROCESS.md`,
   20 and 120 minutes. The owner set 30 minutes in `process/input/assignments.md` (`human-2026-11-30-17-44.txt`);
   `process/input/levels.md` also names 20 and 120. HLR-030 states both facts. Where does the value live, and which
   one is it?

6. **"Keep the watchdog."** `human-2026-11-30-17-48.txt` keeps a watchdog that no source in `process/input/`
   describes (the T-009 task record says: a provider that printed nothing for 15 minutes is stopped). HLR-030 says
   only "the watchdog is kept". Does the owner want its behaviour stated in the requirement?

7. **The candidate identity.** The owner removed the snapshot and chose "take the task identity from the newest
   builder run record" (`human-2026-11-30-17-48.txt`), but no source in `process/input/` states what a candidate
   identity is or that reviews are bound to one; it comes from external reviews recorded in findings F-010, F-011
   and F-020. No draft carries it. Does the owner want a requirement for it?

8. **The manager writes under `process/input/`, and the gate reports an agent change there.** §6.3 and §14.6 stand
   beside the rule that the manager stores the human's words (`human-2026-11-30-09-25.txt`) and makes a stated
   correction (W-001 was needed to clear the gate finding for one). HLR-003 states both. Should the manager's
   storing of the human's words and stated corrections be outside the gate finding by rule, or stay a matter for a
   waiver each time?

9. **The procedure (test, install, cleanup).** The brief gives `procedure.md` one layout line and says that an
   irreversible action waits for a human. The earlier draft HLR-013 said more (who runs each phase, that an install
   of class irreversible is never run by a tool); the file `process/input/procedure.md` says similar things, but it
   is still the template's skeleton. No draft carries a requirement for the procedure. Does the owner want one?

10. **The viewer.** The sources say only "the read-only viewer, carried over" and that it ships in version one.
    HLR-020 carries exactly that. If the viewer has behaviour the owner wants accepted, it needs words from the
    owner.

11. **Rulings on one review.** Several short statements dispose of the items of one review
    (`human-2026-11-30-15-13.txt`, `-15-34.txt` items 3, 4, 5 and 8, `-17-02.txt`, `-17-39.txt`). They are not
    carried, because the lists they answer are not in `process/input/`. If one of them was meant as a standing rule
    (for example "warn so it does not become a loophole"), the owner names it.

12. **"No model calls" and `run-role`.** §5 says the tools make no model calls; §12 lists `run-role`, which
    launches a role on a provider. HLR-020 keeps the brief's words. The reading taken, not stated by a source: a
    tool does not itself call a model to decide anything; `run-role` starts a role.

13. **Drafts with no stated need.** §1 says every rule must name the failure it prevents, and the folder's README
    asks each HLR for the need it serves. The sources state a need for HLR-001, 002, 003, 004, 005, 014, 018 and
    027. For the others the sources give the rule and not, in their own words, the failure it prevents; no need was
    invented. The owner adds one or accepts the draft without.

14. **Acceptance written for this split.** The brief gives acceptance only in §14 and in the planted suite. Where a
    draft had none in the sources, its acceptance restates the rule as something a reader can observe, and adds no
    behaviour. These are: HLR-001, 004 (the skill and headless part), 006, 007, 008, 009, 010, 012, 013, 014, 015,
    016, 017, 018, 019, 020, 023, 024, 025, 026, 027, 028, 029, 030. The owner may want other oracles.

15. **The comments in the layout tree.** HLR-021 keeps the tree of §5 unchanged, so that nothing is lost. Its
    comment lines repeat, in a few words, rules that other drafts own ("Agents read, never write", "deterministic,
    tested, no model calls"). The draft says that those rules belong elsewhere. The owner may prefer the tree without
    them.

16. **HLR-000 after adoption.** No source says what becomes of `HLR-000-asdlc.md` once the drafts are adopted:
    kept as history with the new files governing, or withdrawn. Tasks name `HLR: HLR-000` today.

17. **Challenge and rebuttal at level B.** §16 says they are an exit criterion of `designed` at B and A; the table
    of §10 says at B "yes, when the note lists decisions". The drafts follow the table (HLR-006) and name it from
    HLR-022. If §16 was meant without the condition, the table changes.
