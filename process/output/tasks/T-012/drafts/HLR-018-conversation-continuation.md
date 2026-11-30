# HLR-018 — A role may continue its conversation inside a task

The need. Continuing a provider conversation reuses the context cache.

The requirement. Within a task, a role may continue its provider conversation. Conversation ids are recorded in the
task's `status.md`. Continuation is an optimization: the files are always sufficient (HLR-002).

A conversation id is valid with one provider. When the provider of a role changes, the stored id is removed and a
new conversation starts; the change does not fail the run.

## Acceptance

After a run of a role on a task, `status.md` holds the conversation id. A later run of the same role on the same
task that is asked to continue uses that conversation; a run that is asked to start fresh does not. After the
provider assigned to the role is changed, the next run does not use the old id and starts a new conversation, and it
does not fail because of the old id.

## Sources

HLR-000 §8 (second and third points); §16 (conversation continuation is kept for cache reuse, with files always
sufficient, F-001). `human-2026-11-29-21-08.txt` (F-001). `human-2026-11-30-15-34.txt` (item 9: a session id is
valid with a provider). `human-2026-11-30-15-41.txt` (a changed provider must not fail; remove the session id and
start new).
