# HLR-012 — The impact set for the reviewer, with facts and hints apart

The requirement. Facts and hints are labeled. Dependency and trace data are facts. `lexmap` results are hints and
never appear in a fact list.

`depgraph` gives the module dependencies and each module's reach to the whole system. `lexmap` is carried over from
agent-manager; its output is labeled as hints. `impact` gives, for a change, the union of dependency reach, trace
links, failure modes of touched modules, related findings and `lexmap` hints, with facts and hints separated. This
is the reviewer's impact set. The review record addresses every item of the impact set.

## Acceptance

The output of `impact` for a change shows facts and hints in separate parts, and no `lexmap` result is in a fact
list. A review record names each item of the impact set it was given. The planted case that shows the gate reports
a review record that skips an impact-set item is listed in HLR-011.

## Sources

HLR-000 §6 invariant 4; §7 (the builder's dependency slice and `lexmap` hints; the reviewer's impact set); §12
(`depgraph`, `lexmap`, `impact`; the gate checks whether the review record addresses every impact-set item); §16
(`lexmap` ships in version one).
