Result: findings
Verifier: openai/unknown
Candidate: unknown

## LLR-047 — finding: command selection conflicts with preserved scope

The requirement supports the owner's request: keep the change out of the pack and give the reviewer commands to read it. The digest also preserves change-sensitive request comparison without delivering the change text.

However, its scope contract is inconsistent:

- The introduction retains the prior scope rule.
- P-1 requires the commands to show exactly the previously selected paths, “and no others.”
- The pathspec rule explicitly permits different selection for paths containing `./` or `//`, and for case-mismatched paths on a case-insensitive filesystem.

The case-mismatch example already supplies a counterexample: the second command can list a file that the existing selector excludes. If another valid in-scope change causes delivery of the item, the reviewer receives commands that expose this extra file. “The reviewer sees the listed name and judges it” does not preserve the promised selection.

This affects the project's goal of giving each role the correct task context. The listed oracles do not cover these admitted differences.

**Smallest necessary correction:** retain the existing scope obligation and revise the command rule to meet it. Add explicit oracles for the three documented path forms, with expected results stated independently of the generated commands. If changed scope is intended instead, record it as a derived proposal requiring authority; do not describe it as preservation.

The remaining requirements are specific and traceable within this task: basis and exclusions, empty/error cases, shell quoting, change identity, prompt parity, and measured pack reduction.

## Verification limits

This was a requirements review only; no source or diff was inspected. `conception.md` supplies no substantive boundary constraints.

The required orientation command was attempted but exited before producing a pack: `tsx` could not create its IPC socket (`listen EPERM`). Assessment used the runner-delivered pack, the task record, the owner's recorded words, and the retained scope requirements. No candidate digest was supplied.
