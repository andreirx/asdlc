# T-025 — impact: the reviewer's impact set, and the gate checks the review against it

HLR: HLR-000
Depends on: T-023
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §12: for a change, `impact` gives the union of dependency reach, trace links, failure modes of touched modules, related findings and lexmap hints, facts and hints separated, written where the reviewer's pack reads it. The gate reports a review record that skips an impact-set item (planted defect). Exit: the reviewer's pack of a task holds its impact set; the gate's `impact set` check is evaluated.
