Example `status.md` (the header is rewritten by tools and the manager; the log below only grows):

```
State: built
Level: C
Owner: builder claude/claude-opus-5-5 (lock process/.local/locks/T-001.md, expires 2026-11-29T13:00Z)
Builder conversation: <provider conversation id, or none>
Reviewer conversation: none

Log:
- 2026-11-29T09:10Z proposed → specified (manager; LLR-001, LLR-002)
- 2026-11-29T11:42Z specified → built (builder; candidate 3f9c…; report build-progress.md)
```

The newest review is the highest-numbered `verification/reviews/R-T-001-n.md`; the gate result is
`verification/gate/T-001.md`. Neither is linked from here: the names say it.
