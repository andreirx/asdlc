Result: escalate
Reviewer: codex/gpt-6.2-astra
Candidate: 951509f8d3294e6fe7e6677b8a0459944670413c+e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855

**Freeze the 38 drafts and send them to the owner.** All three corrections requested in `R-T-012-2.md` are present. Some source obligations still appear only in a citation or test case, and two acceptance conditions can reject behavior the brief permits. These are instances of the classes named in the freeze rule in `T-012/task.md`. No fourth builder round is requested.

**Reviewed content:** builder commit `99f6218`, Git tree `0692d2694d13058694e716e5cbc598fe5fccfe9a` at `process/output/tasks/T-012/drafts/`. There were no uncommitted changes under that path. The runner’s candidate digest covers zero draft files and is the same for all three revisions; use the Git tree to identify the 38 drafts, `COVERAGE.md` and `OPEN.md` reviewed here.

### Previous corrections verified

- **Provider failure:** HLR-038 requires both the run record and `run-role` output to show the reason when a failed Codex call supplies one. It does not invent a fallback when no reason is supplied. The builder did not change T-013.
- **Settled source details:** HLR-021 now places timestamps in `status.md`, activity under `.local/`, and the plain-text constraint on `VERSION`. HLR-012 requires `lexmap` in version one. HLR-030 states the provisional 120-minute long-proof limit; `OPEN.md` item 5 keeps the disputed ordinary limit and parameter location separate.
- **Tool and pack ownership:** Adopting HLR-020 no longer requires shipping `view` if HLR-032 is rejected. HLR-004 no longer repeats the transcript-exclusion sentence after its pack table; HLR-007 owns that rule.

### Remaining instances for the owner

| Location | What adoption unchanged would mean | Smallest correction at adoption |
|---|---|---|
| `COVERAGE.md:78`; HLR-011 planted case 10; HLR-012 acceptance | HLR-000 §12 requires the **gate** to check whether an actual review addresses every impact item. HLR-012 tells the **reviewer** what to write. HLR-011 explicitly requires the gate to report the planted omission, but does not explicitly require the same check on a task’s review. Passing the planted case is not the operational obligation. | In HLR-011, say the gate checks the task’s review against the HLR-012 rule. Leave what counts as addressing an item in HLR-012. |
| `HLR-026-config-parity.md:3–10`; HLR-011 planted case 7 | The tool compares **enabled** flags against a reference, but its acceptance expects a difference whenever a flag is **defined** for only one product. If the flag is defined but disabled in A and absent in B, the enabled sets can be identical. A correct comparison would fail this acceptance. | Give HLR-026 a case with a difference in enabled flags. Keep the gate’s undefined-flag case in HLR-011. |
| `HLR-021-layout-and-install.md:23`; HLR-006 activity table | The layout lists a must-not-change list as a `task.md` field without qualification; HLR-006 says **no** at level D. A reader applying the layout alone can reject a valid D task for omitting the list. | Keep the field’s location in HLR-021; qualify its presence by the level rule in HLR-006. |
| `COVERAGE.md:102,111`; HLR-002 and HLR-003 | The table says HLR-002 carries permission to pause at a **slice** boundary; its behavior names only a **task** boundary. It also says HLR-003 carries drafting HLRs **from the brief**; its behavior says only that agents draft requirements for human adoption. Both details are explicit in `human-2026-11-29-21-08.txt`. | Carry the two details in behavior, or mark either as a one-time instruction not carried. Do not count a citation as coverage. |

**Verification and limits.** I independently ran `bash process/verification/outputs/T-012/revise1-checks.sh` and reproduced the counters in `process/verification/outputs/T-012/revise2-checks.txt`: 38 drafts and IDs; 29 human files, four decisions and four waivers named; no missing checked rows; only the known `000` non-draft reference. These checks establish presence, not meaning. Git history places the protected input additions in separate commit `75afd19`, not a T-012 builder commit. No `process/verification/trace/T-012-impact.md` was supplied; there were no numbered impact items to verify. Manual inspection covered the draft changes, source clauses, coverage and open-question tables, prior findings and protected paths. No runtime suite was run; this review concerns requirements, not tool qualification.

```text
DECISION_REQUIRED
Owner: adopt, change or reject each frozen draft. For the affected drafts:
- Change at adoption (recommended): preserve the source behavior and remove the false
  acceptance conditions. Check the changed wording against the cases above.
- Adopt unchanged: the drafts are available for task links, but the listed gaps and
  acceptance conflicts remain. This review does not approve them as resolved.
- Defer or reject the affected drafts: avoid relying on disputed text; the affected
  tasks still need the brief as their source until component requirements are adopted.

The remaining drafts can be considered separately. No draft was adopted and no task
state was changed by this review.
```
