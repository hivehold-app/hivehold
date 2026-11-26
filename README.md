# Hivehold

**Hivehold** is a mobile app concept for helping roommates share household chores fairly, built around a bee-hive metaphor: roommates are worker bees, the household is the hive (tracked via a shared Hive Health meter), and the **Queen Bee** is the app's personality and neutral voice. This repository is Team Mythos's CPSC 344 (HCI) project at UBC and houses the research docs, design specs, and high-fidelity clickable web prototype used for usability testing and the booth demo.

---

## Current State of the Prototype

> **Branch note:** The prototype implementation currently lives on the **`feat/hivehold-prototype`** branch and has **not yet been merged into `main`**.

| Branch | Status | Contents |
| --- | --- | --- |
| `main` | Docs & specs ready | Product brief, field-study requirements, usability study protocol, approved design spec (`2026-11-24`), implementation plan, and earlier concept references. `prototypes/` is empty here. |
| `origin/feat/hivehold-prototype` | **Prototype built & tested** | Full high-fidelity clickable prototype in `prototypes/hivehold/`, with Present (booth demo) and Test (usability study) modes, unit tests, E2E tests, and bundle isolation checks. |

---

## What's Implemented (`feat/hivehold-prototype`)

Built with **React 19, TypeScript, Tailwind CSS v4, Vite, Zustand, and Motion**. There is no backend or database; app state lives in memory and resets cleanly between runs.

### Interactive Shell & Story Flow
- **Desk + iPhone + Notepad UI:** Displays an iPhone running Hivehold on a hand-drawn honeycomb desk next to a ruled notepad with scribble-outs, page flips, and sound effects (on by default).
- **4-Chapter Guided Story:** Walks the user (logged in as **Maya** in a 4-person household with **Jordan**, **Sam**, and **Priya**) from **Wednesday 8:15 am** through **Thursday 7:30 pm**, covering the study tasks (`T1`, `A1`, `T2`, `T3`, `T4`).
- **Chapter Locks:** Prevents out-of-order actions from breaking later story steps while keeping the experience natural.

### Two Entry Points
1. **Present Mode (`/`, `index.html`) — Booth Demo**
   - Guided 4-chapter story without study quizzes.
   - Contextual stuck hints, idle reset, sound toggle, and "start over" / "play again" controls.
   - Verified via `npm run check:bundle` to contain zero Test-mode code.
2. **Test Mode (`/test.html`) — Usability Study Harness**
   - Participant setup (e.g., `P03`) with browser autosave and resume/discard on reload.
   - Sticky-note comprehension quizzes tied to story milestones.
   - Automatic study tracker attributing taps, timings, and off-path/lost events per task.
   - Hidden facilitator strip (`Ctrl+Shift+H`, `Esc` to close).
   - Post-task ease survey, thank-you screen, and facilitator wrap-up with **JSON and CSV export**.

### In-App Features
- **Seeded Starting State:** Wednesday 8:15 am, Maya's trash due tonight (`21:00`), Sam's bathroom cleaning overdue from Tuesday, Jordan's kitchen counters already done, and a populated chore logbook.
- **Core Screens:** `Home` (assigned chores, Hive Health meter, Queen Bee), `Hive` (household status, member streaks, overdue visibility), `Chore Detail`, `Calendar`, `Logbook`, and `Buzz`.
- **Working Flows:**
  - Check off / log chores with confetti celebration and health updates.
  - Add a new chore (with day chips through Sunday).
  - Swap a chore with a housemate (showing availability cues and simulated acceptance).
  - Timed, actionable iOS-style push notification banners (e.g., trash reminder).

### Intentionally Out of Scope / Mocked
- **Buzz (Raise a concern / Req E):** Visible in navigation but intentionally locked; the study focuses on Visibility (A), Timely Reminders (B), and Flexibility (C).
- **No Backend / Auth / Settings / Onboarding:** Everything runs locally in memory.
- **Scripted Intelligence & Timers:** Queen Bee responses, swap replies, and push notifications are scripted/timed (Wizard-of-Oz).
- **Deferred/Dropped Concepts:** The bear threat is kept minimal; the summer-season honey-pot reward was dropped.

---

## Running the Prototype

Switch to the prototype branch first:

```sh
git checkout feat/hivehold-prototype
cd prototypes/hivehold
npm install
```

### Development & Preview

```sh
npm run dev       # Start dev server (http://localhost:5173)
                  #   Present mode: http://localhost:5173/
                  #   Test mode:    http://localhost:5173/test.html
npm run build     # Type-check and build to dist/
npm run preview   # Serve built dist/ on http://localhost:4173
```

### Verification & Tests

```sh
npm test                              # Unit & component tests (Vitest)
npm run lint                          # ESLint checks
npm run build && npm run check:bundle # Verify Present bundle excludes Test-mode code
npx playwright install chromium       # First-time browser setup for E2E
npm run e2e                           # End-to-end Playwright tests for both modes
```

---

## Repository Structure

```text
.
├── AGENTS.md                  # Project context, settled decisions, and conventions
├── docs/
│   ├── product-brief.md       # Single source of truth for product decisions & scope
│   ├── design-requirements.md # Field study findings, scenarios, and requirements A–E
│   ├── usability-study.md     # Study script, tasks, starting state, and metrics
│   ├── prototype-plan.md      # Earlier prototyping plan and term timeline
│   ├── demo-showcase.md       # Booth demo format and rubric
│   ├── conceptual-model.md    # Original hive-metaphor brainstorm
│   ├── shark-tank-pitch.md    # Comparison of earlier concept directions
│   └── superpowers/
│       ├── specs/             # Approved prototype design spec
│       └── plans/             # Prototype implementation plan
├── prototypes/
│   └── hivehold/              # Clickable React prototype (on feat/hivehold-prototype)
└── reference/
    ├── chorus/                # Earlier chore-manager HTML concept
    └── common-ground/         # Earlier board-game HTML concept
```
