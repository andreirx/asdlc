# T-001 — Migration foundation

HLR: HLR-000
Depends on: none
Files: src/
Must not change: process/input/

Replace the carried slice/storage contracts with Markdown task and run records; adapt viewer and transcript paths from .agent-manager to process/; remove obsolete interfaces. Exit: typecheck passes; carried tests pass (viewer tests need a socket-capable environment).
