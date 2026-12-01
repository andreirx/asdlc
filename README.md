# asdlc — an in-repo agentic software development lifecycle

asdlc gives a repository `AGENTS.md` and a `process/` folder. These tell agents how to work, which role does what,
what each role may read and write, and how much process a task needs for its assurance level. The state of the work
is in files in the repository, so any session can be replaced by a fresh one that reads the files. The idea is in
`docs/VISION.md`. The rules are in `process/PROCESS.md` and `AGENTS.md`; this README does not repeat them.

Started from [agent-manager](https://github.com/andreirx/agent-manager); the migration map is
`process/output/design/DDD-000-migration-map.md`.

License: Apache-2.0.

## Install

You need:

- Node 20 or later (`package.json`, `engines`), with npm, and git.
- At least one provider CLI that `process/input/assignments.md` can name: `claude`, `codex`, `antigravity` or
  `copilot`. These are the four providers `run-role` can launch. `init` and `doctor` do not need one.

The package is private and is not published to a registry. Get it from a clone and build it:

```sh
git clone https://github.com/andreirx/asdlc.git
cd asdlc
npm ci
npm run build
```

The command is then `node "<clone>/dist/cli/asdlc.js"`, where `<clone>` is the absolute path of the clone. In this
README, `asdlc` stands for that command. To type it as `asdlc` in your shell (the single quotes keep the double
quotes, so a path with spaces stays one argument):

```sh
alias asdlc='node "<clone>/dist/cli/asdlc.js"'
```

`asdlc` with no arguments prints the usage text: every command and flag.

Install into your repository (`<target>` is the path of your git repository; `run-role` and `gate` use git). Keep
the quotes around each path:

```sh
asdlc init "<target>"
```

`init` copies the template into `<target>`: `AGENTS.md`, `docs/VISION.md` and the `process/` tree (the process plan,
the role prompts, the input skeletons and the empty record folders). It writes the digest of each prompt to
`process/VERSION` and adds the rule `process/.local/` to `.gitignore`. It prints how many files it installed,
refreshed and kept.

When you run `init` again on the same repository, it keeps your files: `AGENTS.md`, `docs/VISION.md` and everything
under `process/input/`. `--force` overwrites them with the template's skeletons. It always refreshes the template's other files
(the prompts, `PROCESS.md`, the README of each record folder): this is the upgrade. It does not touch your records.

Next, fill the files under `process/input/` that `init` names: `hlr/` (your high-level requirements),
`conception.md`, `levels.md`, `assignments.md` (provider and model per role) and `procedure.md` (how to test,
install and clean up). A human writes them, or says them and the manager session places them.

Then check the repository:

```sh
asdlc doctor "<target>"
```

`doctor` reports what is present and each gap: missing template files, prompts that differ from their recorded
digests, input files that are still the skeleton, the ignore rule, the length of `AGENTS.md`, JSON or YAML under
`process/`. It reports; it never fails.

## Directed mode

This is the mode that is in use (`process/PROCESS.md` §6). A human starts a manager session: an agent in the
repository, told that it is the manager. It reads `AGENTS.md` and its role prompt. Then, for each task:

- `asdlc orient --role manager --task <T-###>` prints the pack (the files the role reads, with their size) and the
  legal next transitions.
- `asdlc run-role --role <role> --task <T-###> --purpose <purpose>` launches one role, through the provider and model
  that `assignments.md` names, and writes a run record. One role runs at a time in one working tree.
- `asdlc gate --task <T-###>` evaluates the task against its level after each run and writes
  `process/verification/gate/<T-###>.md`. It never moves the task.
- The manager decides each transition from the gate result and records it in the task's `status.md`.
- `asdlc trace --task <T-###>` writes the task-to-test links that level C asks for.
- `asdlc stop <runId>` stops a run; `asdlc lock status <name>` shows who holds a task, the working tree or a run.

The human gives the decisions that the task's level requires (at level C, the merge). The levels and their gates
are in `process/PROCESS.md`.

## Pull mode

As `process/PROCESS.md` §6 states it: an agent picks a ready task (its dependencies accepted, its inputs present)
and takes the task's lock (`asdlc lock take <T-###> --owner <who>`). That agent then carries the task through, as a
manager would for that one task: it runs the builder, launches the reviewer, the verifiers and the bookkeeper with
`run-role`, and reads the gate after each. It is never its own reviewer.

What exists of it today: the lock (`asdlc lock`), and `run-role`, `gate` and `orient` as in directed mode. No command
lists the ready tasks, and pull mode has not been run (T-018).

## Limits

What asdlc does not do, or has not shown, as the records stand today. Each limit names its record.

By design (HLR-000 §3, non-goals):

- No orchestrator, daemon, queue or scheduler. Nothing runs unless a session or a human starts it.
- No script that chains roles. Each role is launched by one `run-role` call, and a manager or a pull-mode agent
  decides the next one.
- No database and no structured-data records: records are Markdown files.

Not built or not shown yet:

- Pull mode: no command lists the ready tasks, and the mode has not been run (T-018).
- The resume test of HLR-000 §14 ran once: a manager session with no memory resumed T-014 from the files, and no
  task state was lost (`process/verification/outputs/T-005/resume-test.txt`). But what the manager does around a role
  run (which purpose follows which state, who sets `State:` and commits the records, the bookkeeper call) is not yet
  in the manager prompt; the new session took it from git history or guessed it. T-005 is not accepted (F-027).
- Levels B and A (T-006): the gate evaluates levels D and C. At B and A it reports the extra checks as "not
  evaluated": requirements verification by the req-verifier, coverage of changed lines (B) and decision coverage (A)
  by the coverage-verifier, the design note with challenge and rebuttal, config parity, failure modes, level against
  dependency reach. `asdlc trace` gives only the level-C link from task to test: the HLR → LLR → code → test trace of
  level B, and the trace in both directions of level A with unlinked items listed as derived, do not exist. The
  planted defects for these checks are not in the gate's suite (a test with no requirement, a level too low, a flag
  undefined for one product, a failure mode with no detection, a review that skips an impact-set item).
- The tools `depgraph`, `level`, `impact`, `independence`, `config-parity` and `clean` of HLR-000 §12 do not exist;
  the viewer (`view`) is not a command of `asdlc` (T-006). So the reviewer's impact set is not computed by a tool,
  and `orient` reports the dependency slice as not resolved.
- `lexmap` is in the source but is not a command of `asdlc`, and no pack gets lexmap hints (T-017, F-013 item 3).
- Roles run only headless through `run-role`; they cannot be invoked as skills (T-016).
- There is no scenario suite that measures how often agents follow the role prompts (T-015).
- At level C, the merge decision is the human's; a manager cannot accept a task on a clean gate (T-011).
- `asdlc stop` on a Codex, Antigravity or Copilot run: when the provider is running a command of its own, the run ends
  only when that command ends, and the command is not stopped. A Claude run stops at once (F-023).
- `run-role` launches the bookkeeper for a run (`--run <runId>`), to write its session summary. It cannot launch the
  bookkeeper on one record to fill the header lines that record left out (F-013 item 4).
- The gate looks for the stored output of an `EXECUTED` claim only on the line that carries the word, and does not
  read the form `outputs/<T-###>/name.txt`. A claim whose output is named lower in the same list item, or in that
  form, is counted as unevidenced although the file exists (T-021, F-026).
- The `AGENTS.md` that `init` installs says "in this repository: `npm run asdlc -- orient …`". A target repository
  has no such npm script; agents there call the tool as this README's Install part says (T-022, F-025).
