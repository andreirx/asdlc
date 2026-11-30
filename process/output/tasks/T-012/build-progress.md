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
