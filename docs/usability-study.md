# Usability Study Protocol

Team Mythos (November 20, 2026), lightly edited. Course forms, contribution tables and folder links were removed. Updated to say **Hivehold** (the original script said "Hive") and **high-fidelity** (the original said "low-fidelity").

**The prototype must support every task and every piece of state in this document.** See "Prototype requirements this study creates" at the end.

## Overview

At least 10 in-person sessions, each about 30 minutes, with first-time users of the high-fidelity Hivehold prototype. Two methods: observation with think-aloud, and a semi-structured interview.

## Research questions

1. **Visibility.** How well does the design let users quickly identify outstanding chores and the actions available to them?
2. **Timely reminders.** How well does the design alert users about completed and outstanding tasks, and can users easily log a chore?
3. **Flexibility.** How easily can users swap a task with another household member?

Measures:
- **Taps per action.** Average number of taps to complete an action (mark a task done, add a task, swap a task, etc.), measured across three different actions.
- **Lost incidents.** How many times a user gets lost while doing each task for the first time. A user counts as lost when they say so or show confusion while thinking aloud, open the wrong screen and back out, or pause for 15+ seconds while confused or asking for help.

## Methods

| | Observation (think-aloud) | Semi-structured interview |
|---|---|---|
| RQ1 Visibility | Count taps and time per action; time pauses; count wrong turns that need backtracking. | Ask how many attempts tasks took and compare with what we saw; ask how easy and intuitive the interface felt. |
| RQ2 Reminders | Time how quickly users acknowledge a reminder (verbally or by tapping); note whether they act on it or dismiss it; watch how easily they log the chore. | Debrief to catch what we missed and pinpoint when they got lost; ask them to rate how hard logging was. |
| RQ3 Flexibility | Ask the user, with no guidance, to request a swap with another user while thinking aloud; note where they struggle. | Ask what would make swapping easier and what felt unintuitive. |

We chose an interview over a questionnaire because the research questions focus on specific moments in each session, and open-ended follow-ups reveal what participants were thinking at those moments.

## Recruitment

Target: people aged 19+ living with roommates who aren't romantic partners. Each researcher recruits at least two friends from outside CPSC 344, from a range of living situations. Sessions are 30 minutes, in person.

## Coding sheet (one per participant)

Header: participant ID, date, facilitator, note-taker.

| Task | RQ | Optimal taps | Observed taps | Lost incidents | Time and screen of each | Outcome (completed / assisted / not completed) | Notes and quotes |
|---|---|---|---|---|---|---|---|
| T1: Initial understanding | RQ1 | | | | | | |
| T2: Reminder interaction | RQ2 | | | | | | |
| T3: Swapping tasks | RQ3 | | | | | | |
| T4: Checking household status | RQ1, RQ2 | | | | | | |

## Procedure and script

Sessions are held somewhere quiet on the UBC campus (for example X360 or a library study room) with two researchers: a facilitator who reads the script and a note-taker who fills in the coding sheet. Every participant uses the same frozen version of the prototype on the same device.

**Before each session:** reset the prototype to its starting state (**Maya's account, Wednesday, trash due today**). Start a screen recording and label a blank coding sheet (P01–P10).

1. **Welcome.** *"Thanks for coming… Today we're testing an app called Hivehold that helps roommates share chores. We're testing the app, not you… The session takes about 45 minutes."* (Note: the overview above says ~30 minutes. This mismatch has not been resolved.)
2. **Consent.** Collect the signed form. Start recording only after consent.
3. **Think-aloud practice.** Ask them to say what they're looking for and what they expect, and to say "I'm lost" when they are. Practice: setting a phone alarm out loud.
4. **Tasks.** Hand over one task card at a time and read it aloud. The facilitator doesn't help. After ~10 seconds of silence, ask *"What are you thinking right now?"* If they ask for help, reply *"What would you try?"* Give a hint only after 5 minutes, and record the task as assisted.
5. **Interview** (~10 minutes, below).
6. **Debrief.** Thank them, answer questions, stop the recording, file the materials.

## Interview questions

**Visibility (RQ1)**
1. How easy or hard was it to tell what you could do in the app? (1 = very easy, 5 = very hard) Why?
2. Were there moments you felt lost or unsure where to go? Walk me through them. *(Follow-up on a pause the note-taker recorded: "What were you looking for there?")*
3. How clear was it which chores were still outstanding? What did the **hive health meter** tell you?

**Timely reminders (RQ2)**
4. When the **trash reminder** appeared, what did you think you were supposed to do?
5. How hard was it to log the chore as done? (1–5) Would reminders like this help you in real life, or would you ignore them?

**Flexibility (RQ3)**
6. How hard was it to **swap the chore with Jordan**? (1–5) What would have made it easier?
7. After swapping, what did you expect to happen next? Did the app confirm it worked?

**Closing**
8. Is there anything you would change about the app?

## Prototype requirements this study creates

- A **resettable starting state**: logged in as Maya, the day is Wednesday, the trash chore is due today.
- A **hive health meter** that shows the household's state (T1, T4, interview Q3).
- A **trash reminder** that pops up like a push notification and can be acted on to log the chore (T2).
- **Swapping a chore with Jordan**, with clear confirmation that it worked (T3, Q7).
- A view of **household status**: who has what and what's overdue (T4).
- Support for **at least three distinct actions** so taps can be counted (for example mark done, add task, swap).
- Must run on **one device**, frozen, for every participant.
