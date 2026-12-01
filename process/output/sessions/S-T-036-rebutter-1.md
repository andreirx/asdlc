Task: T-036

What was done: The rebutter checked three challenged decisions against source at HEAD `a5f8de6`, LLR-047 with its dated correction, and Git. The rebutter edited no file.

Checks the role says it ran:
- `git diff --stat HEAD~1` with an absolute in-repository pathspec exited 0; with `../asdlc/...` it exited 128 because Git rejected the pathspec as outside the repository.
- `git ls-files --others --exclude-standard` with an absolute in-repository pathspec exited 0 and listed the file.
- The rebutter also inspected LLR-047, `depgraph.ts`, `orient.ts`, `candidate.ts`, `orientation.test.ts`, and `reviewer.md`. No evidence path was named.

Open items and decisions, quoted:
- “Decision: D-2 / Response: concede.” The rebutter says the proposed fix should instead leave out paths that are absolute or whose first component is `..`, with a notice and a test. It recommends no LLR change; it notes the notice wording could be made more exact.
- “Decision: D-4 / Response: concede.” The rebutter recommends adding exclusion assertions to the T-035 no-`Files` test case.
- “Decision: D-6 / Response: concede.” The rebutter recommends changing the bullet in both reviewer prompt copies to refer to the basis named in the pack, including `HEAD` when no start commit is set.
- The rebutter agrees with D-1, D-3, and D-5.

Claims a reviewer should verify: The rebutter cites source locations and reports Git command results, but names no stored evidence path.
