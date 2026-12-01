Result: findings
Verifier: codex/unknown
Candidate: unknown

Requirements-only inspection. No code, diff, or builder transcript was read. The task context supplied no candidate digest.

## LLR-048 — finding: deciding-review selection contradicts its cited contract

Under “Where”, “the newest approved review that names the current candidate” conflicts with LLR-010’s dated correction. That correction selects the newest review naming the current candidate **first**, then considers its result.

Counterexample: review 1 approves the current candidate; review 2 requests revision of that same candidate. Selecting the newest *approved* review selects review 1, although review 2 decides. This can produce an independence result for an approval that no longer counts.

Smallest correction: state that independence evaluates only an approved **deciding review**, selected under the corrected rule. Add an oracle with an older approval followed by a newer revision request.

The different-model comparison, self-review precedence, provider-independent comparison, and explicit alias limitation otherwise give bounded, testable behavior consistent with HLR-000 §10.

## LLR-049 — finding: unreadable ownership decisions can disappear beside a readable approval

Under “The owner half’s result”, an unreadable `Rules` value is listed only when no approving decision exists. The requirements do not require listing it when another decision approves ownership.

Counterexample: decision A approves human ownership; decision B has unreadable `Rules` and names the task. The result should pass from A, while B remains listed for the bookkeeper. This separation is required by HLR-000 §4.4–6 and is expressly established for decision selection by LLR-020.

Smallest correction: require listing each task-naming decision with unreadable `Rules`, independently of the ownership result. Add both input orders to the oracle; expect `pass` and B listed in each.

The task’s dated disposition supplies the selected ownership-record form. No replacement of that settled choice is requested.

## LLR-050 — finding: silent unreadable inputs conflict with the parent’s reporting rule

“What the warning is not” explicitly requires no unknown-key report when an assignment or builder model cannot be read. HLR-000 §4.4–6 instead requires unreadable facts to be reported as `unknown` for the bookkeeper. Deferring this report until a review exists can leave the gap unreported throughout reviewer selection.

Smallest correction: keep the advisory warning absent when its comparison cannot be made, but report the unreadable input separately. This must not create a finding, change the independence result, or cause an enforced failure. Update the format-case oracle accordingly.

## Disposition

Append dated corrections before implementation of the affected rules. These findings preserve the intended guidance without adding a gate or abstraction. They support the VISION’s separation of evidence from approval and its requirement that a fresh session can understand the recorded state.
