# T-032 — clean: removes expired raw material from .local

HLR: HLR-000
Depends on: T-005
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §9 and §12: `clean` removes raw material under `process/.local/` that is past its retention. Exit: `asdlc clean` on a fixture removes what is expired and nothing else; it removes nothing outside `process/.local/`.
