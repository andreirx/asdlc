# HLR-026 — Config parity between products

The requirement. `config-parity` gives, for each product, the difference between its enabled flags or options and
a reference. The levels at which this is done are in the table of HLR-006 (the row "Deactivated code and config
parity").

## Acceptance

For a repository with two products where one flag is defined for only one of them, `config-parity` prints that
difference. The planted case that shows the gate reports a flag undefined for one product is listed in HLR-011.

## Sources

HLR-000 §12 (`config-parity`; the planted defect "a flag undefined for one product").
