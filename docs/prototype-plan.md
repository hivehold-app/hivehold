# Prototyping Plan

Team Mythos's answers to the course's prototyping-plan questions (November 6, 2026), lightly edited. Course instructions, examples and contribution tables were removed. **Some parts are out of date.** Where this file and `product-brief.md` disagree, the brief wins. Changes made since:
- The prototype is **high-fidelity**.
- The stack is **React + Tailwind** (this file's "(?)" is now settled).
- The "yellow bear" is a **very minor** element.
- The summer-season honey-pot reward has been **dropped**.
- The Queen Bee is the app's character, like Duolingo's owl.

---

## 1. Prototyping objectives

We're building a chore manager based on the conceptual model of a bee hive. Each user, a roommate in a shared household, is a "worker" contributing to the health of the home, or "hive". We planned a "queen bee", an unbiased third party that mediates conflict, and a "yellow bear" that terrorises the hive when the week's chores aren't done. We called the Queen Bee an AI assistant but haven't defined what it is (an LLM, deterministic, etc.). Instead of building a real app, we're building a web app that simulates a phone app.

At this stage the priority is **evaluating** the design against the requirements from our requirements report. We're focusing on three of them:
- **Visibility.** If users can't tell the state of the house at a glance, the app is harder to use and causes frustration.
- **Timely reminders.** Reminders get users to come back to the app regularly, and they're the way to engage people with the AI (Queen Bee) and the game parts of the app.
- **Flexibility.** Users must be able to swap tasks with roommates easily, so they can run the household from the app and don't need other channels.

## 2. What must work vs. what can be faked

- **Must work:** users must be able to spot which tasks are theirs and whether they're overdue. The home screen should include their assigned to-do list, a calendar and a ledger (a record of past chores).
- **Must be refined:** the main visuals for the bees and the Queen Bee, since they carry the interactive and game feel.
- **Wizard-of-Oz:** the Queen Bee's interactions can be faked, but they must be woven into the app, not just an AI chat drawer.
- **Low friction:** users should be able to swap tasks, raise concerns and get around the app in as few taps as possible.
- **Notifications:** important, but can be faked with a timed popup that looks like a phone push notification.
- **Static:** chore history.
- **Left out:** login and settings.

## 3. What needs aesthetic polish

To convince people that we understand how a shared household works, the interface must be clean and polished and use the bee-hive analogy fully, with distinctive hive styling. That means more than a colour scheme: animations, design details and theming throughout, so the app feels cohesive and makes roommates feel like worker bees whose contribution matters to the health of the hive. The theming carries into the game features. Bumble's bee-themed styling was suggested as aesthetic inspiration.

## 4. Platform

A mid-to-high-fidelity coded web app in a GitHub repo, built with **React and Tailwind CSS**. A real codebase lets us test state changes for chore swapping and build realistic timed notifications. Login and settings stay out of scope so the prototype is ready for the Week 13 study. No backend or database: nothing needs to be stored.

## Timeline (2026 term)

| Week | Goal |
|---|---|
| 9 | Finish brainstorming, finalise ideas |
| 10 | Settle features and general layout; start the usability study plan |
| 11 | Early prototyping; finish the usability study plan |
| 12 | Prototype refinement and polish |
| 13 | Prototype ready for the demo; usability study data collection |
| 14 | Final written report |

Process: team members build versions of features on top of each week's app version. At the end of each week the team merges them and picks which features go into the next version.
