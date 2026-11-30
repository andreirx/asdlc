# HLR-011 — The gate, trusted through planted defects

The requirement. `gate` evaluates a task against its level (the table in HLR-006 and the exit criteria of HLR-022)
and reports findings with severity. Its result for a task is `process/verification/gate/T-###.md`. A waiver, signed
by a human in `process/input/waivers/W-###.md`, clears a finding. `--enforce` gives CI a failing exit code for real
findings at the task's level; what a tool does with a format problem is HLR-005.

The gate is trusted through a planted-defect suite. The gate must report each of these; the rule that each one
breaks belongs to the requirement named beside it:

1. a requirement with no test (HLR-025);
2. a test with no requirement that is not flagged as derived (HLR-025);
3. a self-review (HLR-007);
4. a level too low for a change that crosses a module boundary (HLR-006);
5. an agent edit under `input/` (HLR-003);
6. a claim with no evidence file (HLR-008);
7. a flag undefined for one product (HLR-026);
8. a transition taken without its exit criterion (HLR-022);
9. a failure mode with no detection (HLR-015);
10. a review record that skips an impact-set item (HLR-012).

The suite has a second half, the cases that the gate must not fail; those are the format cases of HLR-005.

## Acceptance

The gate reports every planted defect of the list. With a waiver for a reported finding in place, the gate shows
that finding as cleared. `gate --enforce` exits with a failure for a real finding at the task's level.

## Sources

HLR-000 §5 (`verification/gate/`, `waivers/`); §11 (each transition has an exit criterion that `gate` evaluates);
§12 (`gate`; the planted-defect suite); §13 item 2 (both halves of the planted suite); §14 criterion 4 (the gate
reports every planted defect). Waiver `W-001` is an instance of a waiver that clears a finding.
