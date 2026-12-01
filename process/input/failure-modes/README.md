One file per level-B/A module, owned by a human; agents propose entries as findings. In prose, per failure
mode: the mode (omission, commission, wrong value, stale value, early, late, silent loss) and what it is;
local effect; effect on dependents (walk `tools/depgraph` up to the product); severity A–D; detection (a
named test, so it appears in the trace; none = a finding); whether it is silent; common cause. Each failure mode opens with a Markdown heading (`##` or deeper), and its section holds one line `Severity: A`, `B`, `C` or `D`.
