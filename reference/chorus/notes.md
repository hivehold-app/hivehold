# Chorus: Prototype Notes

> **Reference only.** Chorus was Approach 1 in the Shark Tank pitch (see `docs/shark-tank-pitch.md`). Hivehold grew out of it. Use it for ideas, not as a spec.

These notes go with `index.html`, a single page of six static iPhone mockups for **Chorus**, a chore app for roommates. Each mockup shows one of the six roles the app plays in the household.

## The scenario

All six screens show the same fictional four-person household, seen from one member's phone:

| Person | Colour | Situation in the prototypes |
|---|---|---|
| Maya | Coral | Steady contributor, 3rd on the leaderboard |
| Theo | Teal | Most active, 1st on the leaderboard, raised the dispute |
| **Priya (viewer)** | Violet | 2nd place, on a 9-day streak |
| Jonah | Amber | Falling behind: disputed log, broken streak, overdue bathroom |

Every screen is set at the same moment (Friday, October 23, 4:37 PM), and the screens tell one connected story. Jonah's disputed dishes log appears in the Arbitrator screen, shows as "Disputed" in the Ledger, has its deadline on the Calendar, and feeds his falling score on the Board. Using one consistent scenario lets someone reviewing the prototypes see how the roles depend on each other instead of judging six unrelated features.

**Why four people?** Two people can settle things face to face. With four, it gets hard to say who did what, side conversations form, and nobody wants to be the one who complains. Those are the problems the Arbitrator and Anonymous Relay roles exist to solve.

---

## The six screens

### 1. Arbitrator / Enforcer: "The big sibling"
**Screen:** Dispute #4, where Theo has flagged Jonah's "Kitchen dishes" log as not actually done.

- **Evidence first.** The dispute holds Theo's short complaint and a photo. Chorus rules on what can be checked rather than on who sounds more convincing.
- **A concrete ruling with a way back.** The ruling doesn't just punish. It says what Jonah must do to recover his points (finish the pan and add a photo), what happens if he doesn't (Theo gets the points), and it shows a countdown. That reads like a fair older sibling setting terms, which is the tone the role asked for.
- **Appeal to vote.** A big sibling still answers to the house. Letting housemates overturn a ruling by vote keeps the app from feeling like a dictator, and it's listed as an open question.
- **Fair-share bar.** Below the dispute, a stacked bar shows each person's share of October's chores. Jonah's 14% is in red against a 25% fair share, and the note says the rotation will give him the next two trash nights. Enforcement happens through the schedule as well as through penalties.

### 2. Logger / Bookkeeper: "The ledger"
**Screen:** The week's ledger.

- **Summary before detail.** Four small tiles at the top show each person's chore count and points for the week, so the most common question ("am I pulling my weight?") is answered without scrolling.
- **One row per entry: who, what, when, points.** Rows carry the avatar colour, a timestamp, the room, and optional "📷 photo" proof.
- **State is visible in the row.** Jonah's dishes entry has a red **Disputed** chip and greyed "+20?" points, showing that a log can be pending and not just done or not done.
- **Covering for someone gets recorded.** "Scrubbed bathroom · on Jonah's behalf" records the work done and who it was done for, so the fair-share maths stays honest.
- **Category chips** (Kitchen, Bathroom, Trash, Floors) suggest filtering without needing a separate screen.

### 3. Reminder: "The persistent nudge"
**Screen:** The iOS lock screen with a Chorus notification. *(Interactive.)*

- **Modelled on iOS Medications.** The notification is clearly part of a repeating series: "Reminder 3 · repeats every 30 min until logged", with the earlier reminder 2 stacked underneath. Nagging is the whole point of this role, so it's shown openly instead of hidden in settings.
- **Act without opening the app.** The three actions are *Log as done*, *Snooze 30 min*, and *Ask to swap*. Logging from the lock screen is the main design bet: the cheaper logging is, the more accurate the ledger.
- **Context in the message.** "Pickup is tomorrow at 7 AM. Bins go to the curb tonight." explains why it matters now, which feels less arbitrary than a generic "you have a chore".
- **Try it.** *Log as done* turns the notification into a confirmation (+10 pts, streak now 10, "Reminders stopped ✓"). *Snooze* updates the repeat line.
- **Lock screen instead of an app screen.** Reminders mostly happen outside the app, so the prototype shows where the user actually meets them.

### 4. Encourager: "Points, streaks, stakes"
**Screen:** The leaderboard ("Board").

- **Streak card in Duolingo style.** A big warm orange card shows the 9-day streak, a row of days with today outlined in dashes, and a single next step ("Log one chore today to make it 10"). A streak freeze chip ("❄ 1 freeze left") lets someone miss a day for a real reason without losing everything.
- **Leaderboard with momentum.** Each row shows rank, total, weekly change (▲/▼) and streak status. The viewer's own row is highlighted so they find themselves instantly.
- **Penalties are specific.** "−15 · Jonah: bathroom 2 days overdue" ties every lost point to a cause. Unexplained penalties feel unfair, and fairness is what the app depends on.
- **Agreed stakes.** First place picks Sunday's takeout and last place cleans the fridge. Rewards and punishments are social and light rather than financial, because money between roommates escalates fast. (Money stakes are listed as an open question.)

### 5. Scheduler: "The rotation, on your calendar"
**Screen:** The week view and agenda.

- **Week strip with person-coloured dots** shows who's on duty each day using the same colour code as every other screen.
- **Sync status in plain words.** "Synced to 4 calendars · updated 2 min ago" makes it clear that chores show up in each person's own Google/iCloud calendar, which is the requested "put events in calendars" behaviour.
- **The agenda ties back to other roles.** Tonight's "Dishes deadline" comes from Dispute #4, and "Bins to the curb" has a reminder on. The calendar is where the other roles' outputs end up.
- **Finding a shared slot.** The dark "Slot found" card shows the scheduler checking all four calendars and choosing Saturday 10 AM for the monthly deep clean. Finding a time for four people is a real pain point.

### 6. Anonymous Message Relay: "Say it without signing it"
**Screen:** The "House notes" channel with a message being written. *(Interactive.)*

- **Original and rewrite side by side.** The raw draft ("ok seriously whoever keeps leaving hair in the shower drain…") sits in a grey box labelled **Only you see this**, struck through. Below it, in a blue-outlined box labelled **The house will see**, is the AI rewrite. The user can always see exactly what will be sent and how it differs from what they wrote.
- **Tone control.** *Gentle / Direct / Light* switches the rewrite. Masking a writing style shouldn't also mean losing your meaning, so the user picks the register.
- **Threats to anonymity beyond wording.** A random 5–40 minute send delay is shown in the footer, because in a four-person house *timing* can give someone away ("Theo just put his phone down…"). All senders show as "A housemate".
- **Past messages are calm and actionable.** The feed shows earlier rewritten notes (music after 11, label leftovers) with reactions. This sets the expectation that the channel is for requests, not attacks.

---

## Design choices across all screens

**One visual system, six jobs.** Every screen shares the same status bar, tab bar (Today · Ledger · Board · Calendar · Inbox), card style and type scale. The screens read as one app, and the tab bar shows where each role lives in the app's navigation.

**A colour for each person.** Each housemate has one colour that appears everywhere: avatars, ledger rows, fair-share bar, calendar dots, event blocks. In a shared app the most common question is "whose is this?", and colour answers it at a glance.

**Semantic colour is separate from brand colour.** The blue accent is for actions and the brand. Green/red are only for good/bad state (points gained, disputes, penalties), and amber/orange is only for streaks and timers. This keeps warnings from blending in with ordinary buttons.

**State shown in form, not just text.** Disputed logs get a chip, overdue chores get a red penalty chip, the current day is outlined, and the viewer's row is highlighted. Anything that needs attention can be seen before reading any text.

**Tone: firm but friendly.** The copy uses plain, specific language ("Jonah, finish the pan and add a photo…") instead of guilt-tripping or cute wording. An app that polices roommates can easily feel hostile, and specific, fair language is what keeps the enforcer roles acceptable.

**Typography.** Bricolage Grotesque (a slightly quirky, chunky grotesque) is used for titles and big numbers to give the app personality. Figtree is the readable body face at small phone sizes. JetBrains Mono appears only on the presentation page for role tags and timers, where it suggests a spec sheet.

**Presentation page vs. app.** The page around the phones follows the viewer's light/dark theme, but the phone screens are always shown in light mode so the app itself looks the same to everyone reviewing it. Each phone has a caption with its role tag, a short title and a one-sentence rationale, so the page works as a self-explanatory presentation board.

**Realistic content, no lorem ipsum.** Real chore names, believable point values, real-feeling times and an actual date. Realistic content shows up layout problems (long names, wrapping chips) that placeholder text hides, and it makes the prototypes easier to understand in testing.

**Minimal, targeted interactivity.** Only two interactions are built: logging/snoozing a reminder and switching rewrite tone. These are the two moments where the experience is hard to judge from a still image: the relief of making a nag stop, and seeing your words change.

---

## Open questions for testing

1. Should a house vote be able to overturn an Arbitrator ruling, and what majority is needed?
2. Should penalties ever involve shared money, or stay limited to points and light social stakes?
3. Is a 30-minute repeat interval motivating or infuriating? Should each person set their own?
4. Does showing a public leaderboard motivate the person in last place, or just shame them?
5. Is a random send delay enough to keep relay messages anonymous in a four-person house?
6. How much photo proof is reasonable before logging starts to feel like surveillance?
