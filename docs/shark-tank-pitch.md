# Shark Tank Pitch (summary of the PDF deck)

This replaces `Mythos - Shark Tank.pdf`, an 18-slide deck (Team Assignment 3, around October 29, 2026). It records everything useful in the deck, so you don't need the PDF. The screenshots are described in words below. The working HTML for Chorus and Common Ground is in `reference/`; the Nudge screens exist only as these descriptions.

**Why it matters:** the deck compared three design approaches. The **Chore Manager scored highest and became the base for Hivehold.** The bee-hive metaphor and game features came afterwards (see `conceptual-model.md`), borrowing ideas from the Board Game. All three were AI-generated concept mockups, and the team said it didn't want the final design to be biased by them.

## Slides 1–4: Problem framing

Same content as `design-requirements.md`:
- **Need statement:** "People who live together need to manage their shared household in a way everyone feels is fair."
- **Central tasks:** (1) agree on responsibilities, (2) raise and resolve concerns.
- **Scenarios:** Alex (five housemates who were strangers, garbage rotation, ignored group chat) and Maya and Jordan (friends with conflicting schedules; Maya does more and doesn't know how to raise it).
- **Requirements:** visibility (Alex), timely reminders on mobile (Alex), flexibility (Alex), persistence (Maya), low-confrontation issue raising (Maya).

## Slide 5: Three approaches

| # | Approach | One line |
|---|---|---|
| 1 | **Chore Manager** ("Chorus") | An all-purpose chore app for roommates |
| 2 | **AI Bot in the Group Chat** ("Nudge") | An AI agent that lives in the household group chat |
| 3 | **Household Board Game** ("Common Ground") | Your home is the board, chores are cards, and everyone plays for the highest score each season |

Differences between them: gamification (3); housemates managing things themselves vs. the app managing them (1 and 3 vs. 2); pulling data from many integrations with permission (2).

## Slides 6–8: Approach 1, Chore Manager (Chorus)

**How it works:** log who did what, send task notifications and reminders, sync with calendars. **Walkthrough:** Alex notices a pan in the sink, checks the app, sees Maya is on dish duty this week, and flags the pan to remind her.

**Screens** (light iOS style, blue accent, one colour per housemate, tab bar Today · Ledger · Board · Calendar · Inbox). Full notes and working HTML are in `reference/chorus/`.
- *Dispute #4:* Theo flagged Jonah's dishes log with a photo. A dark "Chorus ruling" card puts the log on hold, tells Jonah to finish the pan and add a photo, and shows a countdown. Buttons: Appeal to vote / Accept. A "Fair share · October" stacked bar sits below.
- *Lock screen:* "Time to log: trash & recycling", marked "Reminder 3 · repeats every 30 min until logged". Actions: Log as done / Snooze 30 min / Ask to swap. Reminder 2 is stacked below.
- *Ledger:* points tiles for each person, filter chips (Kitchen, Bathroom, Trash, Floors), and entries grouped by day showing points, a "Disputed" chip, photo proof and "on Jonah's behalf".
- *Calendar:* a week strip with person-coloured dots, "Synced to 4 calendars", tonight's agenda, and a "Slot found" card showing the one 2-hour window when all four are free.
- *House notes (anonymous):* earlier notes from "A housemate". The user's raw draft is struck through under "Only you see this", with an AI rewrite under "The house will see". Tone toggle: Gentle / Direct / Light. Sent after a random 5–40 minute delay.

**Liked:** the most straightforward and visible approach; standard notifications give timely reminders and good persistence. **Disliked:** relying on flagging issues can lead to confrontation; less flexible because of the fixed format (swaps are still possible).
**Scores:** Visibility 5, Reminders 5, Flexibility 4, Persistence 5, Low-confrontation 4 → **23/25**.

## Slides 9–11: Approach 2, AI Bot in the Group Chat (Nudge)

**How it works:** an AI bot in the household group chat tracks tasks and sends reminders to each person's phone. **Walkthrough:** Alex asks the bot whose turn it is; the bot pings Sam; Sam is away; Alex agrees to cover; the bot confirms and logs everything.

**Screens** (dark iMessage-style chat, teal bot avatar). The PDF is the only record of these.
- *Group chat "4B Housemates":* the bot posts the week's rota (chore, person, day, points), checked against everyone's calendars. Maya asks to swap vacuuming; the bot suggests Noor vacuums Thursday and Maya takes Noor's bathroom the week after, with "points move with the chore".
- *Private chat, anonymous note:* the user asks the bot to tell the house to clear the shower drain. The bot rewrites the message in its own voice so it can't be traced, previews it with a "what changed" note, and offers Send to 4B / Make it softer / Cancel.
- *Lock screen:* three stacked bot notifications ("Last call: green bin… 6-day streak") with Done / Snooze 30m / Ask for swap.
- *Private chat:* "Kitchen wipe-down logged ✓ +15"; "Did the green bin make it out?" with quick replies Done, it's out / 30 more min / Can't tonight.
- *Private chat:* "I have a midterm Monday night, can someone take kitchen?" The bot checks the calendar and offers two options (move it to Tuesday, or swap with Maya); the user picks one and the bot updates the calendar and rota.
- *Group chat:* weekly standings with streaks and badges ("Dish Wizard"), a late penalty applied "per the house agreement", and a light reward ("Maya wins the week and picks Friday's movie").

**Liked:** easiest for users to adopt; alerts are automatic and go straight to each phone. **Disliked:** no visibility at a glance, because you have to ask the bot; anonymity fails with only two roommates.
**Scores:** Visibility 2.5, Reminders 4, Flexibility 3, Persistence 4, Low-confrontation 4 → **17.5/25**.

## Slides 12–14: Approach 3, Household Board Game (Common Ground)

**How it works:** your home is the board, chores are cards, and everyone plays for the highest score each season. **Walkthrough:** each room is a tile showing its chore, the holder's pawn and the due time. The late "Bins" tile turns red with a bouncing alert token, so Alex can see who has it at a glance.

**Screens** (chunky cartoon board-game style on a mint grid, thick outlines, hard shadows). Full notes and working HTML are in `reference/common-ground/`.
- *Our House:* a 3×3 board of rooms, a GO corner, a Suggestion Box corner, a central **Harmony 72%** meter, a coin balance, and the callout "Bins is 1 day late! Sam holds this card."
- *Trade a card:* the Bins chore card (due date, holder, repeats, points); offer it to Alex, Priya or Jordan, each with availability; add coins to sweeten the deal.
- *Suggestion Box:* an anonymous toggle (houses of 3+), choose a task or rule as the topic, sentence starters, and a preview showing it will appear from "A housemate".
- *House Meeting:* a 4-week points bar chart with an even-share line and a "Busy week" label, a private 1–7 fairness rating, and agenda cards.
- *House Rules:* versioned rule cards ("IN FORCE · v2" with how people voted), a pending rule with Yes! / Tweak it / Not yet, and a timestamped game log.

**Liked:** game state gives persistence; reminders come from game events; swapping is natural because it's built into the game. **Disliked:** mediocre visibility for new users; raising issues inside a game could create a toxic atmosphere.
**Scores:** Visibility 3, Reminders 3, Flexibility 4, Persistence 4, Low-confrontation 2 → **16/25**.

## Slide 15: Self-critique summary

| Requirement | Chore Manager | AI Group Chat Bot | Board Game |
|---|---|---|---|
| Visibility | 5 | 2.5 | 3 |
| Timely reminders | 5 | 4 | 3 |
| Flexibility | 4 | 3 | 4 |
| Persistence | 5 | 4 | 4 |
| Low-confrontation | 4 | 4 | 2 |
| **Total** | **23/25** | **17.5/25** | **16/25** |
| Task 1: agree on responsibilities | 5 | 3.5 | 5 |
| Task 2: raise and resolve concerns | 5 | 5 | 2.5 |

The slide says the best fit for Alex was the Board Game and the best fit for Maya was the AI Group Chat Bot.

## Slides 16–18

Q&A ("Sharks: which approach would you invest in?"), contributions and the AI-use disclosure. Prototypes and the slide template were generated with Claude.
