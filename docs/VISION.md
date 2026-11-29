<!-- Human-written (process-is-context.md, 2026-11-29). Placed verbatim; agents never edit this file. -->

# Process Is Context

*My manager agent forgot what it was managing. More rules made it worse.*

I run a small agent factory on my own projects. A builder writes. A reviewer on a different model checks. A manager session picks the work and decides what happens next.

It held for hours. Then it drifted.

## The drift

The manager ran from the tool's folder. The builder and the reviewer ran inside the project.

Each time the manager refreshed its memory, it reread the tool's own documentation. The other two read the project's.

After a long session the manager knew everything about managing and little about the thing it managed.

I've sat in that meeting.

## Two fixes that failed

**A script.** The first version chained the steps in code: build, review, repeat. It stalled on every small surprise. A missing file. An odd exit code. A script can't decide that something doesn't matter.

**More rules.** I wrote plans, a roadmap, a vision. Context grew. The work did not improve. I covered that in [On Agents Working Alone](https://blog.bijup.com/).

Both fixes treat process as weight. Something you pile on.

## What flight software does

I spent years on avionics code. The standard there, DO-178C, has a reputation for paperwork. The reputation hides the design.

Three ideas carry it:

- **Rigor follows consequence.** Code whose failure can bring down the aircraft must prove every condition in every decision was tested. Code whose failure is a nuisance needs far less. The level comes from what breaks. It does not come from how careful you feel.
- **The author doesn't sign off alone.** At the high levels, someone who didn't write it verifies it.
- **The plan and the proof are separate.** The plan says how you will work. The evidence shows that you did.

And a pilot's checklist is short. It shows up at one moment, for one seat. Nobody reads the aircraft manual on final approach.

My manager needed a checklist for its seat. I had handed it the manual.

## Process as files

So the process moves into the project itself. One root. Plain folders.

- **Input** holds what humans wrote: requirements and decisions. Agents read it. They never edit it.
- **Output** holds what agents derived: detailed requirements, design notes, session summaries.
- **Verification** holds the evidence.
- **Tools** hold the mechanical parts. No model calls inside.

Each role gets a pack: the few files its task needs.

The builder sees the task and the module. The reviewer sees the diff, the requirements and the test report. The reviewer never sees the builder's reasoning. Read someone's argument first and you start agreeing with it.

The manager sees the task list and the open findings. It no longer sees the tool's documentation. That was the leak.

State lives in files. A session is disposable. Kill it, start another, and the new one picks up where the files say.

The claim that folders can replace orchestration code is not mine. [ICM](https://github.com/RinDig/icm-architect) makes it well: numbered folders carry sequence, hierarchy scopes context, markdown carries state. I'm adopting its test too. An agent with no memory must orient, act and report from the files alone.

## A prompt is a plan, not proof

I wanted the prompts to be the trusted layer. They can't be.

A prompt behaves differently on the next model. And an agent saying it followed the rules is a claim. I once had a builder cite a test run that never happened.

So the prompts are the plan: short, reviewed, versioned. A small deterministic checker reads the evidence. Does every requirement have a test? Did someone else review it? Did an agent touch a human file?

The checker reports. It does not drive. A failed check keeps one task open and the rest of the work moving. That is what the script got wrong.

## How much process

Four levels, set by what a failure can reach.

- **An isolated fix.** A task note and a test run.
- **A change inside one module.** Requirements, and a reviewer in a separate session.
- **A change that crosses modules.** A design note, traceability, a reviewer on another model.
- **A change that touches data or can't be undone.** All of it, and a human at each gate.

Most work sits at the bottom. That is the point. Full rigor everywhere is how a factory stops.

To set the level honestly, I'm borrowing one more tool from safety work: list how each module can fail, then walk the dependency graph to see who gets hurt. The failures worth the most attention are the silent ones. The function is gone and nothing reports it.

## Status

I haven't proven any of this. The repository, [asdlc](https://github.com/andreirx/asdlc), is days old. It starts from my earlier tool, [agent-manager](https://github.com/andreirx/agent-manager).

It has two tests to pass.

A fresh agent, told only to read the entry file, must report the state of a task correctly.

A manager killed mid-task must be replaced by one that never saw the conversation, with nothing lost.

If both pass, I'll publish the results, including what broke.

Agents didn't need more rules. They needed the right page at the right moment, and someone else checking the work.
