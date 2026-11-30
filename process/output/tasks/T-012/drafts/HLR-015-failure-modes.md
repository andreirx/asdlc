# HLR-015 — Failure modes for modules at levels B and A

The requirement. For modules at levels B and A, a human owns `process/input/failure-modes/<module>.md`. Agents
propose entries as findings.

Each entry records, in prose: the failure mode; its local effect; its effect on dependents, found by walking
`depgraph` up to the product; severity; how it is detected; and whether it is silent.

Guide words: omission, commission, wrong value, stale value, early, late, and silent loss (a function gone with
nothing reporting it).

- A module's level is the worst severity any of its failure modes reaches.
- A failure mode with no detection is a finding.
- A detection names a test, so it appears in the trace.
- Common cause is listed: anything shared that defeats two checks at once, such as a config flag, a shared library,
  or a builder and reviewer on the same model.

The process gets the same analysis. Each planted defect in the gate suite (HLR-011) corresponds to a failure mode
of a role.

## Acceptance

For a module with a failure-modes file, the module's level is the worst severity in that file, and `level` shows
that it used this severity when it proposes a level for a change that touches the module (the proposal itself also
follows the other rules of HLR-006). A failure mode with no detection is recorded as a finding. Each detection in
the file names a test that the trace shows. Each planted defect of the gate suite names the failure mode of a role
it corresponds to.

## Sources

HLR-000 §5 (`failure-modes/`); §10 ("Failure modes", whole).
