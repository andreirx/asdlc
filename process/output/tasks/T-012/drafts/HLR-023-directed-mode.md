# HLR-023 — Directed mode: a manager session launches the roles

The requirement. In directed mode a manager session, started by a human, launches roles and decides transitions
(HLR-022). The manager does not do a role's work itself: it sends the pack to a builder session and then calls on a
reviewer session.

## Acceptance

The builder and the reviewer of a task are sessions that the manager launched, and neither is the manager session.
The transitions of the task were recorded by the manager session.

## Sources

HLR-000 §11 (the two modes use the same transitions; "Directed"). `human-2026-11-30-15-12.txt` (the manager sends
the packet to a builder session and then calls on a reviewer session).
