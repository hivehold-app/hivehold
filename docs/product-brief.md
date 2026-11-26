# Hivehold Product Brief

**Read this first.** It brings together everything decided across the project docs, so the design-spec agent can usually work from this file alone. Each section names its source. Where this brief disagrees with an older doc, **this brief wins**. The team's decisions from November 23, 2026 are marked **(decision)**.

---

## 1. What Hivehold is

A mobile app that helps roommates share household chores fairly, built around a **bee-hive metaphor**: each roommate is a worker bee, and the household is the hive whose health depends on everyone pitching in. It comes from Team Mythos's CPSC 344 (UBC HCI) project. *(Sources: `conceptual-model.md`, `prototype-plan.md`)*

- **Name:** Hivehold, written with a lowercase "h" in "hold" **(decision)**. Don't use "Hive" or "HiveHold".
- **Need statement:** *People who live together need to manage their shared household in a way everyone feels is fair.* *(`design-requirements.md`)*
- **Lineage:** the Chore Manager approach ("Chorus") won the Shark Tank comparison with 23/25. Hivehold is that chore manager plus the hive theme and light gamification, borrowing some ideas from the Board Game ("Common Ground"). *(`shark-tank-pitch.md`)*

## 2. What we are building in this repo

A **high-fidelity, clickable prototype** **(decision)**: a web page that shows an iPhone on screen, with the Hivehold app running inside it.

- **Stack:** React + Tailwind CSS **(decision)**. No backend or database. All state is in memory and resets on reload. *(`prototype-plan.md`)*
- **Used for:** (1) a usability study with about 10 first-time users (`usability-study.md`) and (2) a booth demo where strangers use it with no help (`demo-showcase.md`).
- **Design spec:** `docs/superpowers/specs/2026-11-24-hivehold-prototype-design.md` (approved 2026-11-24). It settles the §8 open items. **Next step:** the implementation plan, then the build.

## 3. Users and household

- **Target users:** adults (19+) sharing a home with roommates who aren't romantic partners. Field-study participants were split evenly between living with strangers and with friends. *(`design-requirements.md`)*
- **Prototype household: 4 people** **(decision)**. **Maya** is the logged-in viewer and **Jordan** is a housemate; the study script requires both. The other two housemates aren't named yet, so the spec should name them. With four people, anonymous concerns are possible (requirement E needs 3+).
- **Scenarios** to design for (full text in `design-requirements.md`):
  - *Alex:* garbage rotation in a big house of strangers; reminders missed in the group chat; doesn't know whether the person on duty forgot or is away.
  - *Maya and Jordan:* friends with opposite schedules; Maya keeps doing Jordan's bathroom cleaning and needs a low-confrontation way to rebalance.

## 4. Requirements (A–E) and metrics

*(Source: `design-requirements.md`. The bold ones are the prototype's focus, according to `prototype-plan.md` and `usability-study.md`.)*

| | Requirement | Meaning | Metric |
|---|---|---|---|
| **A** | **Visibility** | See at a glance what's outstanding, who owns it and when it's due | ≥ 80% of new users name an overdue task and its owner within 2 minutes |
| **B** | **Timely reminders on mobile** | Reminders and new concerns reach each person's phone; nobody has to check a shared channel | 4 of 5 users correctly state a newly assigned chore within 60 seconds while doing something else |
| **C** | **Flexibility** | Swap, hand off or get cover for a task; the person taking it confirms | ≤ 3 steps to reassign and have it accepted |
| D | Persistence | Record rules, completed tasks and reassignments, each with a date and author | All 3 are recorded |
| E | Low-confrontation issue raising | Raise a concern about a task or rule without confrontation; anonymous in houses of 3+ | Comfort rating (1–7) higher than for a group-chat post |

The study also measures **taps per action** and **times the user gets lost** (a pause of 15+ seconds, a wrong screen and back out, or saying "I'm lost"). So screens should be self-explanatory and core actions should take few taps.

## 5. The hive metaphor

*(Sources: `conceptual-model.md` and `prototype-plan.md`, as updated by the decisions.)*

| Element | Role | Status |
|---|---|---|
| **Worker bees** | The roommates. Each one's contribution keeps the hive healthy. | Core |
| **The hive / hive health meter** | Shared household state that rises when chores get done and drops when they're overdue. The study asks users to read it. Common Ground's "Harmony" meter is the closest earlier version. | Core (required by the study) |
| **Queen Bee** | **The app's personality** **(decision)**: a character who keeps the house in check, delivers reminders and nudges, and acts as the neutral voice in disputes, **like Duolingo's owl**. She can also be the name of the AI assistant. She runs through the app (notifications, empty states, rulings, celebrations) rather than living in a separate chat drawer. Her "AI" is scripted (Wizard-of-Oz). | Core |
| **Honey / honey pots** | Per-person points that fill when you do chores and drain when chores are missed or late. | From the conceptual model; keeping it is optional and up to the spec |
| **Bear** | A threat that appears when the hive neglects chores. **Keep it very minimal** **(decision)**: at most a small visual cue tied to low hive health. Don't build the app around it. | Minor |
| ~~Summer-season honey-pot reward~~ | ~~Gift cards or cosmetics at season end~~ | **Dropped** **(decision)** |

**Aesthetic direction** *(`prototype-plan.md`)*: clean and polished, with a distinctive hive identity that goes beyond colour: animation, detailing and consistent theming everywhere. Bumble's bee styling was mentioned as inspiration. The bee and Queen Bee visuals are the highest-priority polish.

## 6. Prototype scope

*(Sources: `prototype-plan.md`, `usability-study.md`.)*

**Must be functional**
- **Home screen:** Maya's assigned to-do list with clear overdue and due-today states, plus access to the calendar and logbook (chore history; renamed from "ledger" **(decision, Nov 26)**), and the hive health meter.
- **Mark a chore done** (log it).
- **Swap a chore** with a housemate (Jordan in the study), with the other person accepting and a clear confirmation (requirement C, ≤ 3 steps).
- ~~**Raise a concern**~~: visible but **locked** in the prototype **(decision, Nov 24)**. The study focuses on A, B and C only.
- **Household status:** who has which chore and what's overdue.
- **Add a task** (one of the "three distinct actions" whose taps the study counts).
- **Push-notification simulation:** a timed popup styled as an iOS notification. The study's **trash reminder** must be actionable, so the chore can be logged from it.

**Can be static or Wizard-of-Oz**
- The Queen Bee's "intelligence" (scripted responses), notifications (timers), chore history (static data) and calendar sync.

**Out of scope**
- Login, settings, onboarding, a real backend and real persistence.

**Study starting state** (must be resettable): logged in as **Maya**, the day is **Wednesday**, **trash is due today**. The four study tasks are: T1 initial understanding, T2 interacting with the reminder, T3 swapping with Jordan, T4 checking household status.

## 7. Ideas worth borrowing from earlier prototypes

These come from AI-generated concept mockups (`reference/`, `shark-tank-pitch.md`). They're suggestions, not decisions.

- **From Chorus:** one colour per housemate used everywhere (always paired with an initial); brand colour kept separate from status colours (red for overdue, green for done); lock-screen actions (Log as done / Snooze / Ask to swap); ledger rows that show who, what, when and points, plus "on X's behalf"; anonymous notes with an "only you see this / the house will see" rewrite preview and a tone toggle; specific, firm-but-friendly copy; realistic content instead of lorem ipsum.
- **From Common Ground:** a shared house-health meter as the main goal rather than a leaderboard; trade cards that show each housemate's availability; "Busy week" cover cards; system messages that describe tasks rather than people ("Bins is overdue", never "Sam is lazy"); a small, purposeful celebration when someone accepts a swap; respecting reduce-motion.
- **From Nudge:** a bot persona delivering reminders with quick-reply buttons; a calendar-aware swap that proposes options. This is the most direct model for how the Queen Bee could talk.

## 8. Formerly open (now settled by the design spec)

- Names, colours and avatars for the other two housemates.
- Whether honey pots exist and how they relate to hive health.
- The bear's exact (minimal) form.
- Information architecture: tabs, screens and navigation.
- How much of persistence (D) to show: house rules, versioning, the log.
- The Queen Bee's visual design and voice.
- iPhone frame details (model, size, status bar) and how the page around the phone is presented.

Not a design question, but recorded: the study protocol gives both ~30 and ~45 minutes for a session.
