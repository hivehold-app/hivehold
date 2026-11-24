# Common Ground: Concept and Prototype Design Notes

> **Reference only.** Common Ground was Approach 3 (the board game) in the Shark Tank pitch (see `docs/shark-tank-pitch.md`). Hivehold borrows some of its gamification ideas. Use it for ideas, not as a spec.

A mobile board game that helps roommates manage a shared household fairly.

This document covers three things:
1. The game concept and how each mechanic maps to our design requirements (A–E).
2. What each of the seven iPhone prototype screens shows.
3. The visual and interaction design choices behind the prototype.

The prototype is a single file, `index.html`. Open it in any browser.

---

## Part 1: The game concept

### Core idea

The game board is a simplified floor plan of your actual home. Each room or zone (Kitchen, Bathroom, Bins, Living Room) is a tile on the board. Real chores are cards placed on those tiles. You play by doing chores in real life. A season lasts about a month, the way a long Monopoly game would, and it renews instead of ending with a winner.

The game is **cooperative first, competitive second**. Monopoly works by bankrupting your friends, which is the opposite of what a household needs. Everyone shares a **House Harmony** meter that drops when tasks go overdue and rises when they're done. Individual coins add light competition and act as currency for trades.

### Core mechanics, mapped to the requirements

**The board shows the state of the house (Goal A: Visibility)**
- Opening the app shows the board. Each overdue chore appears as a "mess" token on its room tile, with the owner's avatar and due time on it.
- Tiles change colour from clean to due soon to overdue, so the state of the house can be read in a couple of seconds. That supports Metric A1 (name an overdue task and its owner within 2 minutes).

**"It's your turn" notifications (Constraint B: Timely reminders)**
- Each chore is a "turn." When yours comes up, you get a push notification ("Your turn: Garbage, due tonight 8pm") plus a lock-screen or home-screen widget.
- Escalation is gentle and handled by the game, not by a person. The game sends the follow-up reminder, so nobody has to nag. Only the owner gets the escalated reminder; the rest of the house just sees the tile.

**Trading cards (Goal C: Flexibility)**
- This borrows Monopoly's property trading. You hold a chore card and can offer it to a roommate, either as a straight swap ("my bins for your dishes") or with coins attached ("+20 coins if you cover this week").
- The flow is: tap the card → pick a roommate and an offer → they tap Accept. That's 3 steps, which meets Metric C1. The handoff only takes effect once the other person accepts.
- Everyone gets a small number of **Busy Week** cards per season. Playing one asks the house to cover a task without penalty, which matches our finding that people tolerate temporary imbalance but not one-sided patterns.

**The game log and House Rules deck (Constraint D: Persistence)**
- Every action is written to the game log with a date and an author: chores completed, trades accepted, and rules changed.
- Agreed rules are **House Rule cards** ("Dishes done within 24 hours," "Quiet hours after 11pm"). A new or edited rule needs majority acceptance, and the card keeps its version history. This covers all three items in Metric D1.
- Completing a chore can optionally include a photo. A roommate can tap "Not quite" to dispute it, which discourages fake completions without anyone having to make an accusation.

**The Suggestion Box space (Goal E: Low-confrontation issue raising)**
- This works like Monopoly's Community Chest. Anyone can drop a concern card into it. In households of three or more, the card can be anonymous.
- Concern cards are about a task or rule, not a person. Sentence-starter templates help keep the tone neutral, for example: "The bathroom has been waiting a few days. Can we revisit how it's assigned?"
- A concern card goes on the agenda for the next House Meeting. The house can then answer it by proposing a new House Rule card, which turns a complaint into a structured decision.

**Fairness that counts every kind of contribution**
- Each chore has an effort value that the house sets together at the start, so cooking can count alongside cleaning.
- A contribution meter shows everyone's share over a rolling 4-week window rather than weekly. That makes short-term imbalance visible without treating it as a failure.

**The House Meeting at the end of each season (Scenario 2's renegotiation loop)**
- When a season ends, everyone privately rates how fair it felt on a 1–7 scale, the queued concern cards are revealed, and the house can redraft the rotation and effort values.
- It's asynchronous, so people on opposite schedules, like Maya and Jordan, can each take part when it suits them.

### Walking through the scenarios

**Scenario 1: Alex (six housemates, garbage)**
1. Alex opens the app and sees the overflowing-bin token on the Bins tile with Sam's avatar.
2. Sam has already received an escalated reminder.
3. Sam is away, so Sam offers the card in a trade, and Priya accepts it for 15 coins.
4. The board updates for everyone and the trade is logged.
5. When Priya completes it, the rotation advances to the next person.

Alex never has to message anyone.

**Scenario 2: Maya and Jordan (two friends, schedule mismatch)**
1. The 4-week meter shows that Maya has covered the bathroom several times.
2. Anonymity isn't possible with two people, so Maya uses a templated concern card instead.
3. At the House Meeting, both of them rate the season and see the data.
4. Jordan proposes a House Rule card: "Bathroom moves to Maya's rotation; Jordan takes an extra cooking night." Maya accepts it.
5. The next season tests the new arrangement, and both of them rate whether it felt fair.

### Risks to raise in the report
- **Gamification fatigue:** the novelty may wear off. The seasonal reset and the House Meeting help, but we should plan a long-term evaluation.
- **Competitive framing:** if coins become leaderboards, they could worsen resentment. Keeping the shared Harmony meter as the main goal reduces that risk.
- **Anonymity limits:** anonymity can't work in two-person homes, and households of three can often guess who posted. The templates' neutral wording does most of the work there.
- **Buy-in:** the game only works if everyone joins. Onboarding, including mapping the floor plan and setting effort values, should be a short shared setup session.

---

## Part 2: The prototype screens

The prototype follows one **4-person household** (Alex, Sam, Priya and Jordan) through Week 2 of Season 3. Using one household and one storyline (Sam's overdue Bins card) across the screens shows how the features connect, rather than presenting them as unrelated mockups. It's a 4-person version of Scenario 1, and it also touches Scenario 2's renegotiation loop at the end.

Each phone has a caption saying whose phone it is and which design goal it addresses.

| # | Screen | Whose phone | Requirement |
|---|--------|-------------|-------------|
| 1 | Lock-screen reminder | Sam | B: Timely reminders |
| 2 | The house board | Alex | A: Visibility |
| 3 | Trading a card | Sam | C: Flexibility |
| 4 | Accepting the trade | Priya | C: Flexibility |
| 5 | Suggestion Box | Jordan | E: Low-confrontation issue raising |
| 6 | House Rules and game log | Alex | D: Persistence |
| 7 | House Meeting | Jordan | E + D: Resolve concerns |

### 1. Lock-screen reminder (Constraint B)
Sam's lock screen shows yesterday's "Your turn: Bins!" notification and today's escalated one ("Uh oh, Bins is overdue, Sam"). The notification has quick actions (**Done!**, **Trade**, **Busy week**), so Sam can respond without opening the app. Widgets above it show overdue count, due-today count and the Harmony percentage.

*Why:* Our critique found that whiteboards can't alert anyone and group-chat messages get muted or buried. Putting the reminder on the lock screen, addressed to one person, answers Metric B1 directly. The escalation goes only to Sam, so the game does the nagging instead of a roommate.

### 2. The house board (Goal A)
This is the home screen. The house is laid out as a Monopoly-style 3×3 board: rooms are property tiles with coloured bands, there's a **GO** corner (start of the week), a **Suggestion Box** chest corner, and the shared **Harmony** meter in the centre. Each tile shows the chore, the holder's pawn and the due time. Finished tiles get a "DONE" stamp. The overdue Bins tile turns red with a bouncing "!" mess token, and a speech bubble under the board explains it: "Bins is 1 day late! Sam holds this card."

*Why:* Metric A1 asks whether a new user can name an overdue task and its owner within 2 minutes. The red tile, the animated token and the bubble make that answer the most noticeable thing on screen. Putting Harmony in the centre of the board shows that the shared goal comes first.

### 3. Trading a card (Goal C)
Sam's Bins chore appears as a tilted playing card (due time, holder, how often it repeats, effort points). Below it, Sam picks a housemate. Each pawn shows their availability ("Busy till 6", "Free tonight"). Sam can add coins with a stepper, then send the offer. *Interactive: tapping a housemate updates the button label.*

*Why:* Showing availability next to each name removes the "are you free?" message before a trade. The flow keeps Metric C1 at three steps: choose the card, choose who and what, they accept.

### 4. Accepting the trade (Goal C)
Priya gets a bottom sheet: "Sam offers you the Bins card!" It shows the chore, the coins Sam added, how Priya's points would change (41 → 44), and Sam's note. She can choose **Deal!**, **Counter** or **No thanks**. *Interactive: tapping Deal! shows a "DEAL!" stamp, confetti, and a confirmation that the trade was logged.*

*Why:* The requirement says the person taking a task must confirm the change, so the handoff only happens when Priya accepts. Showing her points makes the fairness consequence visible before she agrees. The celebration rewards covering for someone, the opposite of the "just do it myself" pattern from our survey (9/14 respondents).

### 5. Suggestion Box (Goal E)
Jordan writes a concern. The screen has:
- an **anonymous toggle** (labelled as available in houses of 3 or more)
- chips to choose **what it's about** (a task or a rule, never a person)
- **sentence starters** ("This has been waiting", "Revisit the split?", "New rule idea")
- a note-paper text area
- a preview of how it will appear to housemates

*Interactive: flipping the toggle switches the preview between "A housemate" and "Jordan".*

*Why:* Strangers reported much less comfort raising issues, and interviewees used anonymous sticky notes. The chips limit the subject to tasks and rules, and the starters set a neutral tone, so the concern is less likely to read as an accusation. The preview shows exactly what will be revealed before posting, which should help with comfort (Metric E1).

### 6. House Rules and game log (Constraint D)
House Rules are cards. "Dishes done within 24 hours" is **IN FORCE · v2**, shows which version it replaced, where it came from (a Suggestion Box card) and how each person voted. A pending rule ("Quiet hours after 11 PM", 2 of 4 votes) has **Yes! / Tweak it / Not yet** buttons. The game log below lists a trade, a completed chore with a photo, and a rule change, each with an author and a timestamp. *Interactive: the vote buttons can be selected.*

*Why:* Metric D1 requires recording rule changes, completed tasks and reassignments. All three appear on this screen. Version history and the rule's origin answer "when did we agree to that?", which group chats lose over time.

### 7. House Meeting (Goals E + D)
This is the end-of-season review. A bar chart shows each person's effort points over the last 4 weeks, with a dashed "even share" line. Sam's bar is labelled **BUSY WEEK**. Below it are a private 1–7 fairness rating, the agenda (an anonymous concern and a pending rule vote) and a submit button. *Interactive: the rating can be selected.*

*Why:* The rolling 4-week window and the Busy Week label show a short-term imbalance as temporary instead of as a failure, matching what interviewees said they could tolerate. The private rating works like Metric E1's comfort measure and helps the house decide whether to redraft the rotation. It's asynchronous for people on opposite schedules.

---

## Part 3: Visual and interaction design choices

### Iteration history
- **v0.1** used a restrained, utility-app style: muted greens, thin borders, a plain grid for the board. It was functional, but it read as cold and rigid, closer to a task manager than a game.
- **v0.2** (current) is a cartoon board-game look, inspired by mobile versions of games like Monopoly. The aim was to make doing chores feel like playing a game, which is the whole idea behind Common Ground.

### Why a playful style suits this problem
Household fairness is an emotionally loaded topic. A cheerful, toy-like interface lowers the stakes. A red "!" token on a cartoon tile feels like a game event to deal with rather than a public accusation. This supports Goal E: the friendlier the setting, the easier it is to raise problems.

### Board-game vocabulary
Every feature borrows a familiar board-game element, so players can guess how it works:

| Board-game element | Common Ground feature |
|---|---|
| Property tiles with colour bands | Rooms with their chores |
| Player pawns | Housemates (one colour each) |
| Property cards | Chore cards you can trade |
| Money / coins | Coins for sweetening trades |
| GO square | Start of the week |
| Community Chest | Suggestion Box |
| Rulebook / house rules | Voted House Rule cards |
| Game over / new round | End-of-season House Meeting and reset |

### Colour
- **Each housemate has one colour** (Alex coral, Sam blue, Priya purple, Jordan yellow), used on their pawn everywhere: tiles, trades, votes, log entries and chart bars. You learn who someone is once and recognise them on every screen. Every pawn also shows the person's initial, so colour is never the only way to tell people apart.
- **Room colour bands** make the board quick to scan, like Monopoly property groups.
- **State colours are fixed in meaning.** Red means overdue, green means done or confirm, yellow means highlight or the selected option. This keeps Goal A readable at a glance.
- The page uses one bright look with no dark mode, as a deliberate choice: the game is a single coloured world, like a physical board.

### Shape and depth
- Thick dark outlines and hard drop shadows (no blur) give everything a chunky, sticker-like feel.
- Buttons look like physical buttons: they have a shadow below them and press down when tapped.
- Cards, phones and agenda items are slightly tilted, like pieces thrown on a table, which keeps the layout from feeling grid-locked.

### Typography
- **Lilita One** for headings, buttons and numbers: a bold, rounded display face common in casual mobile games.
- **Nunito** for body text: rounded and friendly, but still easy to read at small sizes.

### Motion (kept small and purposeful)
- The overdue mess token gently bobs, so the one thing needing attention draws the eye.
- Accepting a trade triggers a "DEAL!" stamp and confetti, a reward for covering for someone.
- A blinking cursor in the Suggestion Box suggests the note is being written.
- All animations are turned off for users who have "reduce motion" enabled on their device.

### Writing
- Labels are short and conversational: **Deal!**, **No thanks**, **Tweak it**, **Lock in my answer**.
- System messages describe tasks, not people. The game says "Bins is overdue", never "Sam is lazy". Even the reminder to Sam ("Uh oh, Bins is overdue, Sam") is a nudge from the game, not a complaint from a roommate.
- Sentence starters in the Suggestion Box model neutral, problem-focused wording.

### What's interactive (and what isn't)
The prototype is static apart from a few controls, so evaluators can feel the key moments:
- Screen 3: choosing who to offer the trade to.
- Screen 4: accepting the trade (with confetti) and going back.
- Screen 5: the anonymous toggle and its live preview.
- Screens 6 and 7: selecting a vote and a fairness rating.

Everything else (tabs, coin stepper, other buttons) is visual only.

### Known limitations of the prototype
- It shows one 4-person household. The two-person case (Scenario 2), where anonymity is turned off, isn't drawn yet. It would show the toggle disabled with an explanation.
- Onboarding (mapping your floor plan, setting effort values together) isn't included.
- Larger households (like Alex's six-person house in Scenario 1) would need a bigger board or a scrolling layout.
