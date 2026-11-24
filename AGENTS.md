# AGENTS.md

## Project

**Hivehold** is a mobile app (concept) that helps roommates share household chores fairly, using a bee-hive metaphor: roommates are worker bees, the household is the hive, and the **Queen Bee** is the app's personality, like Duolingo's owl. It's Team Mythos's project for CPSC 344 (HCI) at UBC.

This repo holds **high-fidelity, clickable prototypes** of Hivehold: web pages that show an iPhone on screen with the app running inside it. They're used for a usability study and a booth demo.

## Current state

- Research, requirements and the concept are done. They're summarised in `docs/`.
- No Hivehold prototype code exists yet. `prototypes/` is empty.
- The design spec is approved: `docs/superpowers/specs/2026-11-24-hivehold-prototype-design.md`.
- **Next step:** write the implementation plan, then build it in `prototypes/hivehold/`.

## Reading order

1. **`docs/product-brief.md`**: the single source of truth. It covers decisions, scope, requirements, the metaphor and open questions. Most tasks need only this file.
2. Read the source docs only for detail the brief leaves out:
   - `docs/design-requirements.md`: field study, scenarios, requirements A–E with metrics
   - `docs/usability-study.md`: study tasks, starting state and interview questions the prototype must support
   - `docs/prototype-plan.md`: what must work, what can be faked, what needs polish
   - `docs/conceptual-model.md`: the original hive-metaphor brainstorm (partly out of date)
   - `docs/shark-tank-pitch.md`: the three earlier approaches compared (replaces the original PDF)
   - `docs/demo-showcase.md`: demo format and grading rubric
   - `docs/prototype-page-inspiration.md`: ideas (not decisions) for the web page around the phone: task panel, state controls, facilitator tools, test vs present mode
3. `reference/`: two earlier single-file HTML concept prototypes, **for ideas only**. They aren't Hivehold, and you don't need to read them:
   - `reference/chorus/`: the chore-manager approach that Hivehold grew out of
   - `reference/common-ground/`: the board-game approach (source of the house-health meter and trade ideas)
   - Each folder has a `notes.md` explaining the design. Read the notes before opening the large `index.html`.

## Settled decisions (don't reopen them)

- The name is **Hivehold** (not "Hive" or "HiveHold").
- The stack is **React + Tailwind CSS**, with no backend. State is in memory and resets on reload.
- The prototype is **high-fidelity**.
- The household has **4 people**, with **Maya** as the viewer and **Jordan** as a housemate (the study script needs both).
- The **Queen Bee** is the app's character and voice (like the Duolingo owl), not a separate chat feature. Her AI is scripted.
- The **bear** stays minimal. The **summer-season reward** is dropped.
- The usability study's starting state is Maya, Wednesday, trash due today. It must be resettable.

## Conventions

- Put prototype code in `prototypes/`. Docs are Markdown in `docs/`, with lowercase-kebab-case filenames.
- When a decision changes, update `docs/product-brief.md` and this file. Don't add a new doc that contradicts them.
- Use realistic content (real chore names, times, names), never lorem ipsum.
- Keep the docs lean. Don't add course boilerplate, contribution tables, AI-disclosure forms or embedded base64 images.
