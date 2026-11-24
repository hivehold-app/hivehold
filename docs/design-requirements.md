# Design Requirements Report

Team Mythos (CPSC 344, UBC). Written in October 2026, before the team chose the design approach that became Hivehold. Lightly edited: course forms, contribution tables and the chart images were removed. The charts' numbers are all in the text below.

## 1. Background

Living with roommates often raises disagreements over what counts as fair: split bills, shared space and agreed rules among people living separate lives.

**Need statement:** *People who live together need to manage their shared household in a way everyone feels is fair.*

Existing ways people handle this:
- **Communal whiteboard** in a shared spot, acting as a public bulletin board.
- **Household group chat**, used for everything.

Early design considerations: a single source of truth, a low barrier to entry, persistence (tracking changes), accessibility (including visual impairments) and fast alerts.

**Field study.** 14 participants, all of them CPSC 344 students, aged 18+ and living with roommates (people living with family or a romantic partner were excluded). Each did a semi-structured interview and a Qualtrics questionnaire, both in person. The data was anonymised, coded into themes and tabulated.

Research questions:
- RQ1: What are the biggest challenges people face in managing a shared household fairly?
- RQ2: How many people live in a shared household, and how are they related?
- RQ3: What household management strategies do housemates use now?
- RQ4: What does fairness mean to the average person?

## 2. Results

**RQ1: Challenges.** Cleanliness and noise were the biggest challenges. Cleanliness affected most participants; noise affected some very strongly.
- In interviews, 9/14 raised cleanliness, and 6 each raised noise and communication. In the survey, cleaning shared spaces caused tension for 12/13 respondents, and noise was the most frequent problem (3/14 weekly or more). Confidence: high.

**RQ2: Household makeup.** Participants were as likely to live with strangers as with friends. Most often they had one roommate; occasionally six or more.
- 7 (50%) lived with strangers and 7 (50%) with friends or classmates. 6 (43%) had a single roommate and 3 (21%) had six or more. People who knew their roommates beforehand felt closer to them and more comfortable bringing up issues. Confidence: medium.

**RQ3: Current strategies.** Group chats and talking in person were common, but how well they worked varied.
- Group chats: 10/14 (survey) and 7/14 (interviews). Verbal agreements: 9/14 in each. Interviewees described missed messages and trouble communicating around conflicting schedules. Confidence: medium.

**RQ4: Fairness.** Fairness means everyone doing their share of chores and housekeeping. Unfairness is when someone doesn't.
- 71% defined an unfair household as one where a member doesn't do their share of chores or bills, and 50% described fairness as everyone contributing. Self-reports are biased, though: 12/14 (86%) said they live in a fair household, yet 6/14 (43%) felt they contribute more than their housemates and only 3 (21%) disagreed. Confidence: medium.

Other survey facts used later: 6/14 reported tension over garbage at least monthly, 6/13 reported tension over cleaning shared spaces at least monthly, and 9/14 chose "Just do it myself" as their response to unfairness.

## 3. User scenarios

**Scenario 1: Alex, coordinating a large household.** Alex is a university student living with five housemates they didn't know before moving in. The household rotates garbage duty weekly, but full bins are sometimes left sitting. Group-chat reminders get missed, so Alex can't tell whether the person on duty forgot or is unavailable. Alex wants the garbage dealt with without repeatedly taking over someone else's job or creating tension.

Task analysis: find the unfinished task and whose turn it is → contact that person and check their availability → agree on a completion time or arrange cover → tell the affected housemates → confirm it's done and who's responsible next time.

**Scenario 2: Maya, renegotiating with a friend.** Maya shares an apartment with her friend Jordan. Maya wakes early and Jordan stays up late, so they rarely get to talk about chores in person. Informally, Maya does more cleaning and Jordan does more cooking. Recently Maya has kept cleaning the bathroom after Jordan put it off. She wants to explain how this affects her schedule and agree on a fairer split without hurting the friendship.

Task analysis: identify the recurring problem and review the current arrangement → find a good time to discuss it → explain the impact and understand each other's circumstances → agree on responsibilities, deadlines and exceptions → try the new arrangement and review whether both find it fair.

## 4. Central tasks

1. **Coordinate shared responsibilities** (Scenario 1). Agree who does which shared task and when, and how that changes when someone is unavailable. *Why:* garbage, dishes and cleaning were the most widespread sources of tension, and interviewees described delayed chores, rotations and covering for others.
2. **Resolve household concerns** (Scenario 2). As problems come up, housemates say what they need and agree on a fair fix. *Why:* participants living with strangers felt uncomfortable raising issues, 9/14 sometimes "just do it myself", and interviewees described missed messages and clashing schedules.

## 5. Requirements

These letters (A–E) are used in every later document.

**For central task 1: Coordinate shared responsibilities**

- **A. Visibility (goal).** Users can see at a glance which shared tasks are outstanding, who is responsible for each and when each is due.
  - *Why:* garbage, dishes and cleaning were the most widespread tensions, and interviewees described forgotten or late garbage, partly from confusion over whose turn it was.
  - *Metric A1:* % of test users who can name an overdue task and its owner within 2 minutes of first use. Target ≥ 80%.
- **B. Timely reminders on mobile (constraint, applies to both tasks).** Task reminders and new concerns must reach each roommate's phone without anyone having to check a shared channel.
  - *Why:* current strategies failed through missed, muted or slow messages. Whiteboards can't alert anyone and get overlooked outside busy areas; group chats get muted or buried.
  - *Metric B1:* assign 5 users a chore while they do an unrelated task on their phone. At least 4 must correctly state the chore within 60 seconds.
- **C. Flexibility (goal).** Users can swap, hand off or get cover for a task when they're unavailable, and the person taking it on confirms the change.
  - *Why:* interviewees tolerated temporary imbalance (a busy week) but not a one-sided pattern, and several described informal swaps and covers.
  - *Metric C1:* number of steps to reassign a task and have the other person accept. Fewer is better; target ≤ 3.

**For central task 2: Resolve household concerns**

- **D. Persistence (constraint).** The design must record agreed rules, completed tasks and changes in responsibility, each with a date and author.
  - *Why:* rules agreed in group chats get lost over time, and participants defined fairness as keeping to agreed rules.
  - *Metric D1:* how many of these the design records: rule changes, completed tasks, reassignments. All 3 are required.
- **E. Low-confrontation issue raising (goal).** Users can comfortably raise a concern about a task or rule without a face-to-face confrontation, including anonymously in households of three or more.
  - *Why:* participants living with strangers were much less comfortable raising issues, and interviewees used anonymous sticky notes or asked for an anonymous channel.
  - *Metric E1:* mean comfort rating (1–7) from 5 users raising a given concern, compared with posting it in a group chat. Higher is better.
