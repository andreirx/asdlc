# HLR-001 — One root

The need. agent-manager ran from two roots. The manager reloaded the tool's documentation while the builder and the
reviewer read the target's, so the manager lost track of what it managed and the roles drifted apart.

The requirement. The process lives in the target repository. Every role runs there, with the root of the target
repository as its working directory.

## Acceptance

In a target repository, each role that is launched has the repository root as its working directory, and the files it
is told to load are all inside that repository.

## Sources

HLR-000 §2 (both paragraphs, for the root) and §6 invariant 1.
