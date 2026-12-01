# Levels — path-to-level rules and overrides

`tools/level` proposes a level from `conception.md`, the dependency graph and these rules; a human may
raise freely; lowering needs a decision (`Rules: level T-### = <L>` in a DEC file).

Default rules, applied in order, first match wins:

| Rule | Level |
|---|---|
| a change under a path listed in `irreversible:` below, or that touches data migrations, payments, personal data, deployment or secrets | A |
| a change whose dependency reach crosses a product boundary named in `conception.md` | A |
| a change reaching more than one module (it touches two modules or more, or another module uses a touched module) | B |
| a change inside one module with fan-in > 0 | C |
| a change with no dependents (docs, tests only, an isolated fix) | D |

irreversible:
  - (paths)

Parameters (provisional): retention 24 h after task close · lock length 3 h · role timeout 20 min, 120 for long proofs.
