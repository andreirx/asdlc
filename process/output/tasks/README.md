Example `status.md`:

```
Id: T-001
State: built
Level: C
Owner: builder claude/claude-opus-5-5 since 2026-11-29T10:00Z
Lock expires: 2026-11-29T13:00Z
Updated: 2026-11-29T11:42Z
Builder conversation: <provider session id or none>
Reviewer conversation: none
Review: process/verification/reviews/R-T-001-1.md
Verification: none
Gate: process/verification/gate/T-001.md

Transitions (append-only):
- 2026-11-29T09:10Z proposed → specified (manager; LLR-001, LLR-002)
- 2026-11-29T11:42Z specified → built (builder; report build-progress.md)
```
