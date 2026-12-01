Result: findings
Verifier: OpenAI/unknown
Candidate: unknown

Requirements-only review of the delivered pack and the referenced task, level rules, decisions and dependency requirements. No code or diff was inspected. No tests were run. Orientation succeeded with `node --import tsx src/cli/asdlc.ts orient --role req-verifier --task T-024`; the npm entry point could not create its IPC socket under the sandbox.

## LLR-036 — ok

The corrected rule covers existing and new source modules. It distinguishes file scope from directory scope and makes the task’s permitted changes the basis of the proposal. The oracles state independently checkable results.

## LLR-037 — ok

The latest correction follows DEC-020’s heading-based entry form and DEC-021’s documented file-selection rule. Missing and unreadable severities prevent an exact result. The oracles cover complete sections, incomplete sections, duplicate lines, fenced text and severity lines outside sections.

## LLR-038 — finding REQ-6: directory scope can contain an irreversible path without proposing A

**Location:** “Rule 1, the paths (A).”

The rule matches a scope path only when it equals an `irreversible:` item or lies below that item. It does not match a directory scope that contains the item.

**Counterexample:**

- Task scope: `Files: src/`
- Irreversible item: `src/critical/`
- Source files exist under `src/critical/` and another module under `src/`.
- No severity gives A.

The task may change `src/critical/`, but the stated predicate does not match: `src/` is neither equal to nor below `src/critical/`. The remaining rules propose B.

This conflicts with the scope contract and `levels.md` rule 1. The proposal must cover what the task may change, including the irreversible subtree. Otherwise a recorded B can satisfy the gate comparison while permitting changes that require A.

**Smallest correction:** after the existing path folding and directory classification, also match a directory scope when an irreversible item equals it or lies below it. Keep component-based comparisons; `src/` must not match `src2/`. File scopes retain the existing equality-or-descendant test.

**Required oracles:**

- Directory scope containing an irreversible directory or file → A.
- Scope below an irreversible directory → A.
- Sibling directory with a common text prefix → no match.
- A containing directory with no source files still → A; this is a path rule, not a graph rule.
- The CLI comparison and gate check use this corrected proposal.

This is a requirements correction within the existing path rule. It needs no new boundary or abstraction.

## LLR-039 — ok

The command, comparison, lowering-decision handling, unknown outcomes and read-only behavior have specific oracles. The dated correction replaces the obsolete live expectations. REQ-6 must also be covered through this command’s acceptance checks.

## LLR-040 — ok

The check reuses the proposal and comparison policy, distinguishes findings from unknown inputs, and specifies transition severity and waiver behavior. Its planted-defect and format oracles are explicit. REQ-6 must also be covered through the gate acceptance checks.

The requirements are not verified until REQ-6 is corrected. No implementation result or task transition is asserted.
