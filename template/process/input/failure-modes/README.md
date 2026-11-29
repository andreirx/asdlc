One file per level-B/A module, owned by a human; agents propose entries as findings.
Header: `Module: <path>`, `Owner`, `Date`. Then one entry per failure mode:

```
Mode: <omission | commission | wrong value | stale value | early | late | silent loss> — <what>
Local effect: …
Effect on dependents: … (walk tools/depgraph up to the product)
Severity: <D | C | B | A>
Detection: <test name / monitor / check>   # none = a finding
Silent: yes | no
Common cause: <shared flag, library, same model for builder and reviewer, …>
```
