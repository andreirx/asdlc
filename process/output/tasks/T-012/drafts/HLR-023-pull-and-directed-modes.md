# HLR-023 — Two modes: pull and directed

The requirement. Two modes use the same transitions (HLR-022).

Pull. An agent picks a ready task (its dependencies are accepted and its inputs are present), takes the lock in
`status.md`, and works it. Stale locks expire. The lock expiry is a parameter listed in `PROCESS.md`; its current
provisional value is 3 hours. A race for the lock is not a realistic case and needs no handling.

Directed. A manager session, started by a human, launches roles and decides transitions. The manager does not do a
role's work itself: it sends the pack to a builder session and then calls on a reviewer session. A trivial decision
is the manager's to take; it does not ask the owner for it.

## Acceptance

In pull mode, a ready task that an agent picked shows the lock in its `status.md`, and a lock older than the expiry
can be taken by another agent. In directed mode, the builder and the reviewer of a task are sessions that the
manager launched, and neither is the manager session.

## Sources

HLR-000 §9 (lock expiry is a parameter, 3 hours); §11 (the two modes). `human-2026-11-30-15-12.txt` (the manager
sends the packet to a builder session and then calls on a reviewer session). `human-2026-11-30-15-40.txt` (the lock
race is not realistic). `human-2026-11-30-17-52.txt` (the manager should approve a trivial decision itself).
