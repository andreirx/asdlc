Task: T-024
Run: T-024-builder-1 (specify)

# T-024 — test report, specify round

This run writes the low-level requirements of T-024 (level B: full LLRs; implementation after their review). No code
changed; no test was run against code, because there is no new code.

## Deliverables

- `process/output/llr/LLR-036.md` — the change `level` judges: `Files`, the modules each path names (LLR-035's
  reading, but a non-source or test file names none), the touched source files.
- `process/output/llr/LLR-037.md` — a module's severity from `process/input/failure-modes/<first segment>.md`, one
  `Severity:` line per failure mode, worst counts; unreadable → unknown / "at least".
- `process/output/llr/LLR-038.md` — the proposal: `levels.md` rule 1 (`irreversible:` paths), severity, reach rules 3–5
  for modules without severity; highest wins; lower bound and unknown cases; rule 2 not judged.
- `process/output/llr/LLR-039.md` — `asdlc level --task`: output with reasons, the recorded level against the proposal,
  lowering decisions (`Rules: level T = L`); writes nothing; exit 0 (2 for a bad command line).
- `process/output/llr/LLR-040.md` — the gate's `level` check at every level, the planted defect, severity by the first
  transition, the `NOT_YET_BA` placeholder removed.
- `process/output/findings/F-030.md` — four points outside `src/` (rule 3's wording, a `Severity` key in PROCESS.md §2,
  rule 2's product list, the findings the new check gives on T-006, T-013, T-020, T-021).

## Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Baseline facts the LLR oracles cite | the commands named in each section of the file | facts recorded | 10 sections; `depgraph` exit 0, no incompleteness line; `src/cli` used by none; no relative import between `src/cli` files; no failure-modes file but the README; `irreversible:` holds only `(paths)`; DEC-002 lowers T-001…T-005, T-007…T-010 | EXECUTED | `process/verification/outputs/T-024/specify-baseline.txt` |
| Suite, type check | `npm test`, `npm run typecheck` | — | not run: no code changed in this round | NOT RUN | — |

## Not done in this round

- The design note (level B: `designed` follows `specified`); the code; the live oracles of LLR-036 to LLR-040, which
  need the tool.
