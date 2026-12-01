# Ledger — template

2026-12-01 (T-022, F-025, F-028). What the files do not say:

- `init` installs every file under `template/` into a target; there the asdlc npm scripts (`npm run asdlc`,
  `npm run lexmap`, …) do not exist. Text in `template/` names a command only in a form that works in a target
  (`asdlc …`, installed as `template/process/tools/README.md` says), or says that the form is the asdlc
  repository's. asdlc's own `AGENTS.md` may name `npm run asdlc --`; its template copy may not.
- `AGENTS.md` and `docs/VISION.md` are the owner's after the first install (`OWNER_OWNED` in `src/tools/init.ts`): a
  change to their template copy reaches only fresh installs and `init --force`.

2026-12-01 (T-022, implement). `template/process/tools/README.md` and asdlc's own `process/tools/README.md` are the
same file; a change to one is made to the other (`diff` prints nothing after T-022).
