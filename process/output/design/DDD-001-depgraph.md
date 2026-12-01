Task: T-023

# DDD-001 — depgraph: how the import facts are read, where policy and reading live, how `orient` gets the slice

Implements LLR-031 to LLR-035 (verified: `process/verification/reviews/V-req-T-023-2.md`). This note settles only
what those rules leave open: the parser, the placement, the shape of the facts, and two cases the rules cover by
their class rule but do not name. Evidence for the parser: `process/verification/outputs/T-023/design-probe.txt`.

## Consumers

- `asdlc depgraph [--root]` and `asdlc depgraph --around <path>…` (`src/cli/asdlc.ts`): a person or an agent.
- `orient`'s `depslice` selector (`src/tools/orient.ts`), and through it every pack that holds `depslice`
  (`packs.md`: the builder from level C, the builder's `design` purpose), delivered by `run-role` like any pack item.
- Later, not in this task: `level` (T-024), `impact` (T-025), failure modes (T-030) read the same graph. They call
  the same functions; the data shape below is what they get.

## Ownership and flow

```
cli/asdlc.ts ──► tools/depgraph.ts ──────────────────────────► core/depgraph.ts
orient.ts ─────► (reading: git ls-files, read files, stat,      (policy: modules, resolution, edges,
                  parse with the TypeScript compiler API        reach, around-selection, incompleteness,
                  → plain facts)                                rendering; pure, no I/O)
```

1. `tools/depgraph` runs `git -C <root> ls-files -z --cached --others --exclude-standard` (the form
   `tools/candidate.ts` line 35 already uses), keeps the LLR-031 extensions, splits test files from source files.
   Git failing gives the "file list unknown" result with git's first message line (LLR-034).
2. It reads each source file. A read that fails (no permission; a path still in the index but deleted in the
   working tree) gives an unreadable entry with the reason; the file's module is still listed (LLR-034).
3. It parses each text (Decision D-1) and walks the tree for the forms of LLR-032, giving plain facts per file:
   `{ specifier, line, literal: boolean }`, plus whether the parse had syntax errors (Decision D-3).
4. For `--around`, it stats each given path to tell an existing directory (LLR-035); the text rule does the rest.
5. `core/depgraph` takes the plain facts and computes everything else, and renders the text. It never sees a
   TypeScript type, a file handle or a process.

## Decisions

Decision D-1: the parser of the import forms is the TypeScript compiler API (`ts.createSourceFile`, walked with
`ts.forEachChild`), with `typescript` moved from `devDependencies` to `dependencies` in `package.json`.
- Options: (a) the compiler API, `typescript` in `dependencies`; (a') the compiler API, `typescript` left a
  devDependency; (b) a lexical scanner written here; (c) `ts.preProcessFile`; (d) regular expressions over the text.
- Why (a): it is the grammar itself. The probe (`design-probe.txt`) gives, with no extra code: the import in a
  template substitution and in a nested template, and nothing for import-shaped text in a template's text part
  (LLR-032, correction); JSX text with an apostrophe (`<p>don't stop</p>`) does not swallow the next import; a
  regex literal holding `'` does not either; a JSDoc `import('…')` in a comment is not seen; `import type`,
  `export *`, `import q = require(…)`, a type-position `import('…').T`, and a non-literal `import('../b/' + name)`
  all come out with their lines. It is already installed in this checkout (5.9.3, used by `tsc`); the documented
  install (`README.md` lines 26–27: `npm ci`, `npm run build`) installs it. It is loaded only by depgraph.
- Rejected (a'): a package the code imports at run time must be declared as a run-time dependency; as a
  devDependency it works only because the documented install happens to install devDependencies; under
  `npm ci --omit=dev` depgraph fails with module-not-found.
- Rejected (b): the scanner must decide regex against division and must know JSX text; an apostrophe in JSX text,
  common in `.tsx` files of the repositories asdlc is carried into, opens a string that never closes. The scanner
  could report such a file (never silent), but then most `.tsx` files of a React repository would read "not
  resolved" and every reach there would carry the incompleteness line: correct but useless. Its own grammar would
  be the largest and least tested part of the tool.
- Rejected (c): it does not report a non-literal `import(…)`/`require(…)` (LLR-032 requires the report) and gives
  no line for it.
- Rejected (d): fails the counterexamples of LLR-032 (template text, comments) by construction.
- Cost of (a): about 23 MB on disk (already present), a load of the library when depgraph runs; one new edge from
  `tools` to an npm package. **Scope:** `package.json` and `package-lock.json` are outside `Files: src/`; option (a)
  needs the manager to add them to the task's `Files` (in `package-lock.json` the change is the root entry's two
  dependency lists and the `dev` flag of the `typescript` entry, line 4170 today). See the DECISION_REQUIRED block of run T-023-builder-4.

Decision D-2: policy in `src/core/depgraph.ts`, reading in `src/tools/depgraph.ts`; no new folder.
- Options: (a) core + tools, the split of `core/gate` and `tools/gate` (ledger, 2026-11-30, T-004); (b) a new
  adapter folder for the parser (`src/adapters/typescript/`); (c) everything in `src/tools/depgraph.ts`.
- Why (a): the graph rules (LLR-031 module, LLR-032 resolution, LLR-033 reach, LLR-035 selection) are pure over a
  file list and import facts, so they are tested with plain data and no repository. The parser has one caller and no
  second implementation in view; a folder for it is structure without a force. With (a) the graph of `src/` keeps
  its 15 modules and its 39 edges: `core/depgraph.ts` imports nothing outside `core`, `tools/depgraph.ts` imports
  `core` (an edge that exists), `cli` and `orient` import `tools` (edges that exist). The live oracles of LLR-031 to
  LLR-033 stay as written.
- Rejected (b): one more module and one more edge (`tools → adapters/typescript`), for no current variation. Rejected (c): mixes policy with git and file reads; the unit oracles would each need a git fixture.

Decision D-3: a file whose parse has syntax errors is listed under "Not resolved" ("read with syntax errors; its
imports may be incomplete") and counts as an incompleteness item (LLR-034, correction), its found imports kept.
- Options: (a) as stated; (b) ignore syntax errors (the parser recovers and finds most imports).
- Why (a): the class rule of LLR-032's correction — a dependency depgraph cannot establish is never absent in
  silence. A recovering parser can lose a statement after the error; the probe's broken file kept both imports,
  which shows recovery, not a guarantee. The errors come from the public `Program.getSyntacticDiagnostics` over a
  program built from the already-parsed files with `noLib` and `noResolve` (no file read, no type check). Code that
  compiles has none, so this repository's live output does not change. If the challenge holds that this adds a
  requirement, the alternative is (b) with an LLR-034 correction stating it.

Decision D-4: the facts handed from `tools` to `core` are plain data defined in `core/depgraph.ts`:
`SourceFacts = { sourceFiles: string[]; testFileCount: number; imports: Map<path, ImportFact[]>; unreadable:
{ path, reason }[]; syntaxErrors: string[] }`, with `ImportFact = { specifier: string | null; line: number }`
(`null`: not a single string literal). The file list may also be `{ unknown: reason }`.
- Options: (a) this shape, one record of what was read; (b) `core` calls a reader function passed in (a port).
- Why (a): the reading has no variation to invert; data is simpler to test and to reuse in T-024/T-025/T-030.
  Rejected (b): a port with one implementation and one caller.

## Details recorded, not decisions

- Script kind by extension: `.ts .mts .cts` (and `.d.ts`) as TS, `.tsx` as TSX, `.js .mjs .cjs` as JS, `.jsx` as JSX.
- The walk takes `ImportDeclaration`, `ExportDeclaration` with a specifier, `ImportEqualsDeclaration` with an
  external module reference, `ImportTypeNode` (a type-position `import('…')`, read as the `import('<s>')` form of
  LLR-032), and a call whose callee is the `import` keyword or the identifier `require`. A string literal or a
  no-substitution template is a literal; anything else is non-literal. `require.resolve(…)` is not a call of
  `require` and is not read. JSDoc is not walked. Line = 1 + the line of the node's start.
- Lines in the output are repository paths with `/`, sorted as strings (LLR-034); reach by a walk over the reverse
  edges from each module, with a visited set (ends on cycles; LLR-033).
- `orient` calls a `tools/depgraph` function and passes its text to `add(word, label, text)`, as the `diff` selector
  does; the label reads `(asdlc depgraph --around <paths>: facts)`.

## Must not change

- `process/input/` (task.md).
- `moduleOf` in `orient`, the `ledger` and `failure-modes` selectors and their file names (task.md, F-029 point 1).
- Every other `orient` selector, the accounting format, `renderNotResolved`; `packs.md` and its template copy.
- Every other `asdlc` command, its output and its exit codes; the usage text beyond the depgraph lines.
- `package.json` beyond moving `typescript` (D-1), scripts and other dependencies unchanged.
- Test expectations other than the two LLR-035 names (`src/tools/run-role.test.ts` line 120,
  `src/tools/orientation.test.ts` line 63).

## Verification

The oracles of LLR-031 to LLR-035 and their corrections, as unit tests of `core/depgraph` on plain facts and of
`tools/depgraph` on `T-023-*` git fixtures; the probe's cases as unit tests of the walk; the live runs of the LLRs,
stored under `process/verification/outputs/T-023/`; `npm test` and `npm run typecheck`.

## 2026-12-01 — entry (T-023 implement, run T-023-builder-5)

1. **D-1 as corrected by B-T-023-1** (task.md, "the design after challenge and rebuttal"). The sentence of "Details
   recorded" "A string literal or a no-substitution template is a literal; anything else is non-literal" is replaced:
   a specifier is literal only when its node is a plain string literal (`ts.isStringLiteral`), in all five positions
   (import and export declarations, `import x = require(…)`, a type-position `import(…)` whose argument is a literal
   type holding a string literal, an `import(…)`/`require(…)` call). Any other node there, a backtick template
   included, gives `specifier: null`, which `core/depgraph` reports with file and line and counts as incomplete.
   Implemented in `importFactsOf` (`src/tools/depgraph.ts`); tested by `src/tools/depgraph.test.ts` (`a/backtick.ts`).
2. **One more consequence, found when the suite ran:** the `depslice` item is computed from the source tree, which a
   builder run changes. In `run-role`'s "is this the same request" comparison (LLR-008, `accountingInputs` in
   `src/core/run-record.ts`) the item made every finished builder run's next pack new, so a repeated identical request
   launched a second builder (`src/tools/run-role-restart.test.ts`, "a third call launches nothing", failed). The
   `depslice` row is now left out of that comparison, as the `status.md` row already is; it stays in the accounting
   and in the run record. This keeps the rule the ledger states (2026-11-30, correction 8): for a builder, the source
   tree is not part of "the same request"; a session that wants a builder run after the graph changed uses `--again`.
   Options considered: (a) leave the row out of the comparison — taken; (b) change the restart test's expectation —
   rejected, it would give up a preservation duty (HLR-000 invariant 12) that LLR-035's preservation clause keeps;
   (c) make the slice independent of the tree — not possible, the slice is a fact about the tree.

## 2026-12-01 — entry (T-023 revise round 1, run T-023-builder-6, after R-T-023-1)

Flow, steps 1 and 2, as built after the review:
- Before listing, `tools/depgraph` asks git for the repository root (`git rev-parse --show-toplevel`) and compares its
  real path with the given root's; when they differ the facts are `not-root` (a fourth kind of `SourceFacts`, beside
  `unknown` and `read`) and no file is listed (R-T-023-1 change 2; LLR-034 correction).
- Each listed source file is read through its real path, and only when that path is inside the repository's real
  path; otherwise it is unreadable with the reason "it resolves outside the repository; not read" (change 1). This
  is the containment rule `orient` already applies (`readContained`), written again in `tools/depgraph` because
  `orient` imports `tools/depgraph` and the reverse import would be a cycle between the two files.
- The point 2 of the earlier entry (the `depslice` row left out of the comparison) is narrowed to the builder, and
  the notice says when the left-out row changed (change 5; LLR-008 correction).

## 2026-12-01 — entry (T-023 revise round 2, run T-023-builder-7, after R-T-023-2)

The two path checks of the round-1 entry, as corrected:
- "Inside the repository" is decided by components: the path from the repository's real path to the file's real path
  is outside only when it is absolute or its first component is `..`. A directory named `..shared` is inside
  (`inside`, `src/tools/depgraph.ts`, now exported for its test).
- The root check has three steps, each with its own reason: the given root's real path (failure: "the root <root>
  cannot be resolved (…)"), git's repository root (failure: "git rev-parse --show-toplevel failed: …"), the real path
  of what git gave, with only git's line end removed (failure: "the repository root git gave, <path>, cannot be
  resolved (…)"). A root whose name ends in a space keeps it.
