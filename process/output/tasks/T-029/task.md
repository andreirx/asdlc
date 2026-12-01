# T-029 — config-parity: per-product diff of flags against a reference

HLR: HLR-000
Depends on: T-005
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §12: `config-parity` gives, per product, the diff of enabled flags or options against a reference. The gate reports a flag undefined for one product (planted defect). Exit: `asdlc config-parity` on a fixture with two products; the planted defect is reported.
