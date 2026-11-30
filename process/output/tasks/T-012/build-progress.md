# T-012 — builder test report

## Run T-012-builder-1, purpose specify, 2026-11-30

Baseline: start commit 951509f8d3294e6fe7e6677b8a0459944670413c (from `status.md`). In the tree before this run and
not mine: the `Start commit` line in `status.md` and `runs/T-012-builder-1.md` (written by `run-role`).

Deliverable: `process/output/tasks/T-012/drafts/` — thirty drafts `HLR-001-…` to `HLR-030-…`, `COVERAGE.md`,
`OPEN.md`. No LLR and no code, as the task says.

How the four rules of the task were met:

- Orthogonal: each rule is stated in one draft; `COVERAGE.md` section 4 lists every place two drafts touch, the
  owner of the rule and the drafts that only name it.
- Independent: a draft refers to another only by its id, for a rule that the other owns; no draft restates another's
  text, so one can be changed or dropped without rewriting another (a reference to a dropped draft is then a dead
  name, the only effect).
- Complete: `COVERAGE.md` section 1 has a row for every section, invariant, tool, deliverable and criterion of
  HLR-000; section 2 a row for each of the 28 `human-*.txt` files (several rows where a file says several things),
  the three decisions and the waiver.
- Nothing new: sentences of the earlier drafts that no source states were dropped (listed in `COVERAGE.md` section
  3); needs were written only where a source states them; gaps and contradictions are the 17 questions of `OPEN.md`.
  Acceptance text that the sources do not give is listed in `OPEN.md` item 14.

Checks. The script is `process/verification/outputs/T-012/specify-checks.sh`, run from the repository root with
`bash process/verification/outputs/T-012/specify-checks.sh`; its stored output is
`process/verification/outputs/T-012/specify-checks.txt`.

| Check | Expected | Actual | Label |
|---|---|---|---|
| 1. thirty drafts named `HLR-###-<slug>.md`, title on line 1, no header key, Acceptance and Sources sections | bad: 0 | drafts: 30; bad: 0 | EXECUTED |
| 2. every `human-*.txt`, DEC-001…003 and W-001 is named in COVERAGE.md | missing: 0 | human files: 28; missing: 0 | EXECUTED |
| 3. every section and numbered item of HLR-000 has a row | missing: 0 | missing: 0 | EXECUTED |
| 4. every HLR id used in the folder is a draft; every draft is in COVERAGE.md | bad: 0 | ids: 30; bad: 0 | EXECUTED |
| 5. bare numbers in COVERAGE.md and OPEN.md resolve to drafts | only `000` (HLR-000 itself) | UNKNOWN NUMBER 000 | EXECUTED |
| 6. nothing changed under the must-not-change list | 0 | 0 | EXECUTED |

What the checks cannot show: that a row of COVERAGE.md names the right draft, that no rule is stated twice, and
that no draft says more than its sources. Those are by inspection (mine, INFERRED until the reviewer reads the
drafts against HLR-000 and the human files).

NOT RUN: the test phase of `process/input/procedure.md` (the file is the template's skeleton and names no
command); `npm test` (no file under `src/` changed).

No ledger entry: `process/output/ledger/` has entries per code module, and this task touches none.

## Run T-012-builder-2, purpose revise, 2026-11-30 — corrections for review R-T-012-1

In the tree before this run and not mine: `runs/T-012-builder-2.md` (written by `run-role`). New inputs since round
1, now in COVERAGE.md: `human-2026-11-30-19-16.txt`, `DEC-004`, `W-002` to `W-004`.

The drafts are now thirty-seven, `HLR-001` to `HLR-037`. Three files were renamed because their content narrowed:
`HLR-014-run-summaries.md`, `HLR-023-directed-mode.md`, `HLR-024-one-role-per-worktree.md`.

Each required change, and the rule that closes its class:

1. Decisions that affect future work. Rule: a decision or a ruling is carried when it says how later work is done;
   only the approval of one task's merge is not. HLR-017 now carries DEC-002 whole (T-006 re-verifies `run-role`,
   the gate and the trace tool at level B before asdlc is installed anywhere else), in the requirement and in the
   acceptance. New HLR-031 carries the start commit (DEC-001), "the candidate is the one the newest builder run
   recorded" (`human-…-17-48.txt`, DEC-003) and the warning for a present but blank `Start commit` line
   (`human-…-17-39.txt`); no digest rule and no snapshot is inferred (OPEN 7 says what stays unstated). `.obsidian`
   has its own COVERAGE row and OPEN 20. DEC-001, 003 and 004 were read again by this rule; DEC-004 has only the
   approval.
2. HLR-003 no longer has a general exception. W-001 is described in COVERAGE.md at its scope (one finding, one
   commit); the demo scope of §14.6 is back in the acceptance; the policy question is OPEN 8.
3. One owner for each rule, one draft for each concern that can be kept alone. Rule for the split: a draft whose
   parts the owner could keep one without the other is split. Rule for ownership: a draft that touches another's
   rule gives only the id.
   - The tree in HLR-021 holds paths and names the owner for a path; it no longer says "Agents read, never write",
     "no model calls", "each linked to an HLR", "human-signed", "task evidence".
   - HLR-007 no longer lists what a reviewer or verifier receives; the pack table of HLR-004 owns that.
   - No acceptance section repeats a planted case; HLR-011 alone has the list (nine drafts changed).
   - Splits: HLR-020 → 020 + 032 (viewer); HLR-024 → 024 + 033 (builder commits); and, by the same rule, HLR-009 →
     009 + 035 (findings), HLR-014 → 014 + 036 (retention), HLR-023 → 023 (directed) + 037 (pull), HLR-028 → 028 +
     034 (§1's rule). COVERAGE.md section 3 says which drafts stay whole and why; section 4 is rewritten.
4. Acceptance asks for the rule and no more. Rule: each acceptance sentence must be true of every behaviour the
   sources allow. Corrected: HLR-018 (continue when asked; a fresh run is valid; after a provider change the old id
   is not used), HLR-015 (the module's level apart from the proposal for a task), HLR-010 (no next role started or
   scheduled; "nothing keeps running" removed), HLR-037 (a stale lock does not hold the task; the age question is
   OPEN 19), HLR-030 (the limit alone does not end the run; two limits, ordinary and long-proof; no value chosen),
   HLR-012 (the review states what it checked for each item). Found by the same rule in the other sections and
   corrected: HLR-013 ("by changing only `assignments.md`" removed), HLR-024 ("works in the worktree itself"
   removed), HLR-033 ("a commit for each round" → "the work is in commits the builder made"), HLR-003 (demo scope).
5. No draft decides an open question. Rule: where two sources differ, the draft carries only the part on which
   they agree, and no draft refers to OPEN.md. HLR-007/004: OPEN 18 (§6.6 against §7). HLR-023: the "trivial
   decision" sentence is out of the draft (OPEN 4). HLR-006: the level-B cell for challenge and rebuttal reads "yes,
   at the least when the note lists decisions" (true under §10 and under §16; OPEN 17); HLR-022 names the table.
   HLR-030: no ordinary timeout value (OPEN 5).

Checks. Script `process/verification/outputs/T-012/revise1-checks.sh` (the round-1 script with decisions and
waivers read from the folders, and check 7 added), run from the repository root with
`bash process/verification/outputs/T-012/revise1-checks.sh`; stored output
`process/verification/outputs/T-012/revise1-checks.txt`. The round-1 script and output are unchanged.

| Check | Expected | Actual | Label |
|---|---|---|---|
| 1. drafts named `HLR-###-<slug>.md`, title on line 1, no header key, both sections | bad: 0 | drafts: 37; bad: 0 | EXECUTED |
| 2. every `human-*.txt` (29), decision (4) and waiver (4) is named in COVERAGE.md | missing: 0 | 37 files; missing: 0 | EXECUTED |
| 3. every section and numbered item of HLR-000 has a row | missing: 0 | missing: 0 | EXECUTED |
| 4. every HLR id used is a draft; every draft is in COVERAGE.md | bad: 0 | ids: 37; bad: 0 | EXECUTED |
| 5. bare numbers resolve to drafts | only `000` | UNKNOWN NUMBER 000 | EXECUTED |
| 6. nothing changed under the must-not-change list | 0 | 0 | EXECUTED |
| 7. no planted case in an acceptance outside HLR-011 (HLR-005 and HLR-015 own theirs); no draft refers to OPEN.md; the tree repeats no rule text | bad: 0 | bad: 0 | EXECUTED |

As in round 1, the checks show presence, not meaning. That each acceptance asks for no more than its rule, and that
no rule has two owners, is by my reading of all 37 drafts (INFERRED) until the reviewer reads them.

NOT RUN: the test phase of `process/input/procedure.md` (skeleton, no command); `npm test` (no file under `src/`
changed). No ledger entry (no code module touched). No temporary root was created.
