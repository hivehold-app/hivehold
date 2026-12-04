# Hivehold Prototype — Design Spec

Date: 2026-11-24 · Status: draft for approval · Feeds: the implementation plan

Reads with `docs/product-brief.md` (source of truth for decisions) and `docs/usability-study.md` (the protocol this prototype serves). Where this spec fills a gap the brief left open (brief §8), it says so. Items marked **(builder's call)** were settled by the spec author, not the team; the team may override them.

---

## 1. Intent

A high-fidelity, clickable Hivehold prototype: a semi-realistic iPhone in the middle of a desk-like web page, running the Hivehold app, with a playful notepad beside it that walks the person through **one cohesive story, one chapter at a time**.

It serves two uses with one codebase:

- **Test mode** — the usability study (~10 participants, moderated, think-aloud, followed by an interview). It measures and exports everything the team's coding sheet needs as a downloadable JSON (+ CSV) file.
- **Present mode** — the booth demo. Strangers play the same story unaided in under 10 minutes, with no measurement.

It focuses on three requirements: **A Visibility**, **B Timely reminders**, **C Flexibility (swap)**.

### Goals
- The study protocol still holds: the facilitator reads each notepad page aloud as the task card, and nothing on screen gives hints.
- Testers can complete the four study tasks (T1–T4) plus an "add a chore" action without help from the UI labels being given away.
- The shell feels like a game: fun, rewarding, polished, impressive — not like an exam.
- Analysis is near-zero effort: one file per participant whose `tasks` rows match the coding sheet columns, plus a CSV of those rows.
- Test mode and Present mode are independent: Present mode ships no test code and can be extended without touching Test mode.
- Fast and responsive.

### Non-goals
- Requirements D (persistence) and E (concerns) beyond static display. "Raise a concern" is visible but locked.
- Login, onboarding, settings, backend, real persistence, real notifications.
- Viewer switching (seeing the app as Jordan). Possible later as a Present-mode extra.
- Automatic "lost" detection (idle timers, quick back-outs). Testers may be reading or listening to the facilitator; the team judges lostness from recordings and the interview.

### Anti-goals (failure even if it works)
- Notepad or UI copy that hands testers the interface's labels ("tap Swap").
- Realistic bee imagery of any kind (phobia concern). All bee iconography is abstract: hexagons, dots, ovals, doodles.
- Test-mode conditionals sprinkled through app components.
- A leaderboard or anything that ranks housemates against each other.
- The tester ever seeing timers, error counts or "wrong" in harsh terms.

---

## 2. Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | One codebase, two Vite entry pages (`index.html` Present, `test.html` Test). Shared core: app, story, shell. App emits typed events on a one-way bus; story and test layer subscribe. | Present bundle can't contain test code by construction; simple single repo. |
| B | One page with `?mode=test`, test code lazy-loaded. | Simpler setup, but `if (testMode)` checks tend to creep into components. |
| C | Two apps in a monorepo; Test imports Present as a package. | Strongest isolation, but workspace/versioning overhead too heavy for a course team. |

The team picked **A**.

---

## 3. Architecture

### 3.1 Modules and the dependency rule

The project lives in `prototypes/hivehold/` (a standalone Vite project, per AGENTS.md).

```
src/
  app/        Hivehold inside the phone (screens, components, store, seed data)
  story/      chapter definitions (data) + story engine (matches events → crosses items)
  shell/      desk, notepad, phone frame, page-flip, celebrations, Present chrome
  events/     typed event bus (mitt) + event type definitions
  test/       Test-mode only: setup, quizzes, logger, path tagger, facilitator strip, survey, export
  entries/    present.tsx, test.tsx (the two roots)
index.html → entries/present.tsx
test.html  → entries/test.tsx
```

Dependency rule (enforce with an ESLint `no-restricted-imports` rule or `eslint-plugin-boundaries`):

- `app` imports only `events` (to emit). It never imports `story`, `shell` or `test`.
- `story` imports `events` and `app` types (to read state for matchers).
- `shell` imports `app`, `story`, `events`.
- `test` imports anything. **Nothing imports `test`** except `entries/test.tsx`.

### 3.2 Events (the seam between modes)

The app announces what happens; it doesn't know who listens.

- **Semantic events**, emitted by app logic: `chore.logged {choreId, source: 'banner'|'home'|'detail'|'hive', onTime}`, `chore.added {choreId, name, day}`, `swap.requested {choreId, to}`, `swap.accepted {choreId, by}`, `notification.shown {id}`, `notification.action {id, action}`, `notification.dismissed {id}`, `sheet.opened/closed {id}`, `screen.opened {screen, via}`, `tab.selected {tab}`, `locked.tapped {target}`.
- **Tap events**: every interactive element in the app is wrapped in (or uses) a small `Tappable` / `useTrack(id)` helper that emits `ui.tap {target, screen}` with a stable dotted id (e.g. `home.chore.trash.check`, `swap.picker.jordan`). Taps on the phone screen that hit no interactive element emit `ui.deadTap {screen, x, y}` from one listener on the screen root.
- In Present mode the bus has one subscriber (the story engine). The cost of emitting is negligible.

### 3.3 Story engine (shared)

Chapters are plain data:

```ts
type Chapter = {
  id: 'ch1' | 'ch2' | ...;
  taskIds: string[];             // study task ids this chapter covers, e.g. ['T2', 'A1']
  title: string;                 // handwritten page title, e.g. "Wednesday, 6:40 pm"
  situation: string;             // one handwritten line
  clock: { day: 'Wed'; time: '6:40' }; // drives the status bar + app "now"
  enter?: (app: AppApi) => void; // scripted state changes on entering (e.g. schedule the banner)
  locks?: string[];              // tap-id patterns locked while this chapter is open (§6.4)
  items: Item[];
};
type Item =
  | { kind: 'action'; id; text; taskId; done: (e: AppEvent, s: AppState) => boolean }
  | { kind: 'quiz'; id; text; taskId; quizId; presentAlt?: ActionItem }; // quiz body lives in test/
```

- Items are crossed off in any order unless `after: itemId` is set.
- On chapter start the engine sets the app's locks to the chapter's `locks` and quietly returns the phone to Home (§6.4). The app only knows "these tap ids are locked", never which chapter is open.
- Quiz items exist only in Test mode. In Present mode a quiz item is replaced by its `presentAlt` action item if one is given, otherwise omitted. The quiz content (question, options, accepted answers, feedback) lives in `test/quizzes.ts`, keyed by `quizId`, so Present mode never bundles it.
- When all items on a page are crossed, the engine waits ~900 ms (let the scribble land), plays the page flip, runs the next chapter's `enter`, and starts it.
- The engine exposes `onItemCrossed`, `onChapterStart/End` callbacks; the test layer hooks these for timing.
- Adding a Present-mode chapter = adding a data object. Test mode only needs a change if the chapter should be measured.

### 3.4 Test layer (Test mode only)

Wraps the shared shell via composition/slots (e.g. `<Shell overlay={<FacilitatorStrip/>} itemRenderer={TestItem} />`), never by flags inside shared components.

- **Logger** subscribes to every bus event and story callback; stamps each with `t` (ms since session start), current `chapterId`, `taskId`, and `screen`.
- **Path tagger**: each study task declares its expected route as a list of on-path tap/screen ids (see §6). Every `ui.tap`, `ui.deadTap`, `screen.opened`, `tab.selected` and `locked.tapped` during a task is tagged `onPath: true|false`.
- **Quizzes, facilitator strip, survey, export** — see §7–§8.

### 3.5 State

- App state in a Zustand store (chores, housemates, hive health, streaks, clock, nav stack, notifications). Seeded from `app/seed.ts` (the study starting state). `reset()` re-seeds.
- Story state (current chapter, crossed items) in a small separate store.
- Test state (session meta, event log, quiz attempts) in a third store owned by `test/`.
- Everything is in memory. Reload = fresh start. (Test mode additionally mirrors the log to `sessionStorage` on every event so an accidental refresh mid-session can offer "Resume P03?" — **builder's call**, cheap insurance.)

---

## 4. Tech stack

Versions checked against npm on 2026-11-23.

| Concern | Choice |
|---|---|
| Build | Vite 8 multi-page (`build.rollupOptions.input: { index, test }`), React 19, TypeScript |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite`; design tokens in a CSS `@theme {}` block |
| Animation | `motion` (`motion/react`): screen push/pop, sheets, banner, page flip, layout animations; `<MotionConfig reducedMotion="user">` at both roots |
| Celebration | `canvas-confetti` with a hexagon `shapeFromPath`, `disableForReducedMotion: true` |
| State | `zustand` (three stores above) |
| Event bus | `mitt`, typed |
| Icons | `@phosphor-icons/react` (fill/duotone) in the app; `lucide-react` in facilitator UI |
| Primitives | `radix-ui` for quiz radio groups, facilitator dialog, focus management in the shell |
| In-phone nav | Hand-rolled screen stack in the store + `AnimatePresence` (no URL router) |
| Sheets & banners | Hand-rolled with Motion, rendered inside the phone frame (library sheets/toasts portal to `body` and escape the frame) |
| Phone frame | Hand-rolled CSS (§5.1); current frame libraries are stale |
| Fonts | Fontsource, self-hosted (works offline at the booth) |
| Sound | Plain `HTMLAudioElement` for the two or three effects; muted by default |
| Tests | Vitest + Testing Library (story matchers, path tagger, export shape); Playwright: one full Test-mode run that asserts the JSON download, one Present-mode run |

The prototype must work **offline** (study rooms and booth Wi-Fi are unreliable): no CDN assets, fonts bundled.

---

## 5. Visual design

### 5.1 The phone

- iPhone 16 Pro proportions: 393 × 852 pt viewport, ~55 px corner radius, titanium-toned bezel (off-black with a subtle 1 px lighter rim and a faint highlight gradient), side buttons as small absolutely-positioned divs, Dynamic Island pill (~126 × 37, 11 px from top), home indicator.
- Status bar: system font stack (`-apple-system, "SF Pro Text", Inter`), time from the story clock (e.g. `6:40`), signal/Wi-Fi/battery glyphs. The Dynamic Island can expand briefly when a notification arrives (nice-to-have).
- Scaling: the phone renders at its native pt size and is `transform: scale()`d to fit the viewport height (max 1.0 on large screens). Taps work at any scale.
- Straight-on, no tilt (the notepad carries the playful tilt).

### 5.2 Palette

Shared tokens; the shell uses muted variants, the app uses the saturated ones.

| Token | Value | Use |
|---|---|---|
| `paper` | `#FFF8EC` | off-white, app background, notepad |
| `ink` | `#1F1A14` | off-black, text, outlines |
| `honey` | `#FFC529` | brand yellow, hive meter fill, primary buttons |
| `amber` | `#FF8A1F` | brand orange, streak flame, accents, celebration |
| `desk` | `#E9E2D3` | shell background (muted, warm) |
| `graphite` | `#4A4540` | pencil scribble, handwriting |
| `redpencil` | `#C8442F` | margin feedback on wrong quiz answers |
| `late` | `#E2483D` | status: overdue (never used for brand) |
| `done` | `#2FA36B` | status: done |

Housemate colours (always paired with an initial, never colour-only) — fills brief §8 open item:

| Housemate | Colour | Notes |
|---|---|---|
| **Maya** (viewer) | coral `#F2705B` | |
| **Jordan** | teal `#1FA39A` | opposite schedule to Maya; free Friday |
| **Sam** | violet `#8C6BE0` | owns the overdue bathroom |
| **Priya** | sky `#3D8BFD` | away on a trip until Thursday |

Bumble is inspiration only: yellow on off-white with near-black, rounded shapes, honeycomb motifs. Do not copy Bumble's exact yellow, logo or hexagon mark.

### 5.3 Shapes and motion (app)

Common Ground–style cartoon language, toned slightly for a phone:
- 2 px `ink` outlines on cards and buttons; hard offset shadow (`0 3px 0 ink`), no blur.
- Chunky buttons that press down 3 px on tap (Duolingo-style).
- Hexagon motifs: avatars are rounded hexagons with the housemate's colour and initial; the hive meter is a cluster of hex cells; tab icons sit in soft hex pads when active.
- Motion: screen push/pop (iOS slide), sheets spring up, list items animate in/out (`layout`), check-off morphs the checkbox into a filled hex with a tiny bounce, streak number pops +1, hive meter cells fill with a honey "pour".
- All motion respects `prefers-reduced-motion` (fades instead of movement, no confetti).

### 5.4 Abstract bee iconography

- **Queen Bee (the app's character, Duolingo-owl style):** a plump rounded hexagon body in `honey` with two soft `ink` bands, two dot eyes, a small rosy cheek, a tiny three-point crown, two translucent oval wings. No legs, stinger, antennae segments, fuzz or realistic texture. Expressions via eyes/mouth only: neutral, cheerful, proud (eyes closed smile), concerned (brows), sleepy. Built as an SVG React component with an `expression` prop; idle bob animation.
- **Worker bees (housemates):** the hex avatar with two tiny dot antennae on top. That's the whole bee.
- **The bear (minimal):** when hive health < 40%, a small doodled paw print appears at the edge of the hive meter. Not reachable in the scripted story; exists for Present-mode state play later.
- **Doodle bee (shell only):** a pencil-sketched version (circle + two loops for wings + dotted flight trail) used on the notepad.

### 5.5 Typography

| Where | Font | Why |
|---|---|---|
| App headings, numbers, buttons | **Fredoka** (variable) | rounded, game-like, friendly |
| App body | **Nunito** | rounded companion, very readable at small sizes |
| Status bar | system SF stack → Inter | looks native on Macs/iPhones |
| Notepad items and titles | **Caveat** | casual handwriting, legible |
| Margin notes / red pencil | **Gochi Hand** | a second "hand" so feedback reads as a comment |
| Facilitator & setup screens, survey labels | **Inter** | neutral tool voice, clearly outside the story |

Notepad text minimum 22 px (Caveat runs small). App body 15–17 pt.

### 5.6 Voice

- The Queen Bee is warm, a little regal, firm-but-friendly, short. "Bins night, Maya. The hive is counting on you." Never shames people: messages describe tasks ("The bathroom is a day late"), never people ("Sam is lazy").
- Notepad items are plain, lowercase, goal-shaped, and never use app labels.

---

## 6. The story

### 6.1 Household and starting state (study reset state)

- Viewer **Maya**, **Wednesday**, story opens 8:15 am.
- Hive health **68% · "Buzzing"** (bands: ≥ 80 Thriving, 60–79 Buzzing, 40–59 Drowsy, < 40 Wilting).
- Streaks (on-time chores in a row): Maya 6, Jordan 3, Sam 0, Priya 4.

| Chore | Owner | Due | State |
|---|---|---|---|
| Take out trash & recycling | Maya | **Wed (today), by 9 pm** | due today |
| Clean bathroom | Sam | Tue | **overdue 1 day** |
| Vacuum living room | Maya | Fri | upcoming |
| Wipe kitchen counters | Jordan | Wed | done this morning |
| Dishes (weeknights) | Jordan | Thu | upcoming |
| Clean out fridge | Priya | Sat | upcoming (Priya away until Thu) |
| Mop kitchen floor | Sam | Sun | upcoming |

Hive-health deltas: logging on time +6, swap accepted +2 (coverage), new chore added +0. Story values after each chapter are deterministic (68 → 74 → 76). The meter shows a small delta chip against the story's opening ("▲ 8 since Wed morning") so a trend is readable.

Chore detail is read-only apart from its actions (Log done, Swap); chores can't be edited or reassigned in place.

### 6.2 Chapters

Notepad copy below is final-draft; the builder may polish wording but must keep it label-free. Optimal taps are counted from the first tap the task needs.

**Cover page (both modes).** Notepad cover: "Hivehold" in handwriting, a doodle bee, "You're Maya. Four bees, one hive." and a single "open the notebook" button. Test mode shows this after facilitator setup.

**Chapter 1 — "Wednesday, 8:15 am" — T1 Initial understanding (RQ1, Req A)**
Situation: *"First coffee. Get a feel for the hive."*
- *which household chore is overdue?* then *whose chore is overdue?* — quizzes (short answer: bathroom ✓; MC: Maya / Jordan / Sam ✓ / Priya). "Overdue", not "running late", which reads as being late for something. Present alt: action — open the overdue chore's detail.
- *which of your chores is due today?* — quiz (MC: take out trash ✓ / vacuum / clean bathroom / nothing). Present alt: action — open the trash chore's detail.
- *how's the house doing overall?* — quiz (MC: thriving / **doing okay (Buzzing)** ✓ / struggling / can't tell). Present alt: action — tap the hive meter (opens a small explainer bubble from the Queen).
On-path: Home screen, Home chore rows, hive meter. Optimal taps: 0 (readable from Home).

**Chapter 2 — "Wednesday, 6:40 pm" — A1 Add a chore + T2 Reminder (RQ2, Req B)**
Situation: *"Priya texted — the plants are thirsty and she's still away."*
- *put the plants on someone's list for tomorrow* — action: `chore.added` with a name containing "plant" (or chosen suggestion chip "Water plants") for Thu. (Task **A1**.) No plants chore exists in the seed, so there's nothing to edit instead.
- *what chore does the notification want you to do?* — quiz (Test only, short answer, accepted if it mentions trash/bins/garbage/recycling), measuring Req B comprehension. It is **hidden until the banner first shows** (or the trash is logged), then written onto the page with a handwriting animation, so T2 always starts from the reminder.
- *you've just taken the trash out. log it* — action: `chore.logged {choreId: trash}` from any source. (Task **T2**.) Hidden until the quiz is crossed so it can't give the answer away; a log made earlier crosses it as soon as it is. In Present mode, with no quizzes, it shows when the banner drops.
- Scripted: 5 s after the add-chore sheet opens (or 20 s after chapter start if it hasn't), the **trash notification** drops in as an iOS banner over whatever is on screen: Queen Bee icon, "Hivehold · now", *"Bins night 🗑️ Pickup is tomorrow at 7 am. Log it once they're out."*, inline actions **Log it** · **Snooze 30 min** · **Ask to swap** (Ask to swap is locked in this chapter, with the standard locked response). Banner auto-collapses to a stacked notification on the lock-screen-style top edge after 8 s and re-drops every 30 s until handled (like Chorus "repeats until logged"). Snooze re-drops once after 20 s.
- Logging (from banner or Home) plays: checkbox → hex fill, "+6" honey drips into the meter (68 → 74), Maya's streak 6 → 7 pop, Queen Bee proud: "On time. The hive hums."
On-path A1: Home "+" (or Hive "+"), add-chore sheet fields, Save. Optimal taps: 4 (+ → "Water plants" chip → Thu chip → Save) — assignee defaults to Maya; changing it is optional.
On-path T2: banner, banner actions, Home trash row. Optimal taps: 1 (banner **Log it**). Record `timeToFirstReactMs` = banner shown → first tap on banner or trash row; record `logSource`.

**Chapter 3 — "Wednesday, 9:05 pm" — T3 Swapping (RQ3, Req C)**
Situation: *"Exams Thursday and Friday. You won't have time to vacuum."*
- *get someone to cover friday's vacuuming* — action: `swap.requested {choreId: vacuum}`.
- *make sure it actually went through* — action: `swap.accepted` (fires automatically).
- *who's vacuuming friday now?* — quiz (Test only; MC: Maya / **Jordan** ✓ / Sam / nobody yet). Present alt: none.
Swap flow (≤ 3 steps after opening the chore, Req C): Vacuum row → chore detail → **Swap** → bottom sheet "Who can cover?" lists housemates as hex cards with availability chips derived from their calendars ("Free Fri" for Jordan; "Away" for Priya; "Busy Fri" for Sam) → pick Jordan → optional "Offer in return" chips (Jordan's Thu dishes / nothing, just a favour — default "just a favour") → **Send request**. Request card shows "Waiting for Jordan…" with a pulsing hex. After ~3 s, a banner: "Jordan accepted 🎉 Jordan's got Friday's vacuuming." Celebration: hex confetti, Queen Bee cheerful, the vacuum chore animates from Maya's list to Jordan's on the Hive view, hive +2 (74 → 76), ledger gets a row "Jordan covers Vacuum · on Maya's behalf". If Maya offered dishes, the Thu dishes move to Maya.
Picking Sam or Priya is allowed (off-path) and gets a scripted decline after ~3 s ("Sam can't this time") so the tester can try again.
On-path: Home vacuum row (also Hive vacuum row), detail, Swap, picker, Jordan, return-offer chips, Send. Optimal taps: 4 (row → Swap → Jordan → Send).

**Chapter 4 — "Thursday, 7:30 pm" — T4 Checking household status (RQ1/RQ2, Req A)**
Situation: *"Priya's back and asks how the house is doing."*
- *catch up on who's doing what* — action: open the Hive tab. (Present mode keeps this.)
- *what's on priya's list this week?* — quiz (MC: **clean out fridge** ✓ / vacuum living room / mop kitchen floor / nothing, she's been away). Only the Hive view lists Priya's chores, and no earlier chapter can change them (a swap to Priya is always declined). Replaces an earlier "anything still late? whose?", which repeated chapter 1's answer. Present alt: action — open Priya's fridge chore from the Hive view.
- *whose streak is the longest right now?* — quiz (MC: **Maya** ✓ (7) / Jordan / Sam / Priya). Deterministic: Maya's on-time trash log always happens in ch2. Present alt: none.
- *how's the hive now compared to wednesday morning?* — quiz (MC: **better** ✓ / same / worse); readable from the delta chip. Present alt: none. The correct option is worked out when the answer is checked, from hive health against the seed 68: above → better, equal → same, below → worse. On the normal path it's always "better"; a facilitator Skip of chapters 2 and 3 can leave it at 68.
On-path: Hive tab and its rows/avatars, Home (status visible there too). Optimal taps: 1 (Hive tab).

**Ending.** After the last cross-off: the doodle bee zips across the pad with a "bzzz!" (sound if enabled), the page shows a big handwritten "the hive is happy :)", hex confetti over the phone, Queen Bee proud on screen. Present mode: "play again" (and auto-reset after 90 s idle on this page). Test mode: proceeds to the survey (§8).

### 6.3 Locked and shallow areas

All five tabs render; only focus areas go deep.

| Area | Depth |
|---|---|
| **Home** | Polished, functional: Queen line of the day, hive meter, streak, Maya's chores grouped Late / Today / This week, check-off, chore detail, Swap, "+" add chore. |
| **Hive** | Polished, functional: hive meter + all four bees (hex avatar, streak, chores list each, late badge); tap a chore → same chore detail; "+" add chore. |
| **Calendar** | Display only: week strip Mon–Sun, coloured dots per housemate, today highlighted, list of the day's chores. No navigation, no event detail. |
| **Ledger** | Display only: ~10 static history rows (who, what, when, "on X's behalf"), plus live rows appended by this session's logs/swaps. Rows not tappable. |
| **Buzz** | Display only: Queen Bee note feed (scripted), and a **"Raise a concern"** button that is locked. |

**Locked behaviour:** any locked control (Raise a concern, chips/rows in shallow tabs, Ask to swap in ch2, profile avatar, settings gear, and the chapter locks in §6.4) responds with a small wiggle and a Queen Bee speech bubble: *"This part of the hive is still being built."* It emits `locked.tapped`. It never navigates. In Present mode only, if the tester is off-path, the notepad's current item gets a faint pencil underline wiggle as a gentle nudge (**builder's call**; no nudge in Test mode).

### 6.4 Out-of-order actions

**Rule (Test mode):** a tester must never be able to complete a later chapter's goal early, or do something that makes a later chapter impossible. Anything that would is locked (standard locked behaviour above) until its chapter opens, so the facilitator's Skip is a last resort, not a recovery tool.

**Present mode is free roam (decision, Dec 4).** Booth visitors can explore and do anything, in any order. A page's lines cross in any order (no line waits on another), and a goal met on an earlier page crosses as soon as its page opens. The only lock kept (a chapter's `presentLocks`) is the vacuum's check-off and log through chapter 3, because logging it hides its swap and leaves chapter 3 impossible.

Each chapter lists its locks as tap-id patterns, where `*` matches one dot-separated segment (`*.chore.*.check` matches `home.chore.trash.check` and `hive.chore.vacuum.check`). The cover page uses chapter 1's locks; the ending page has none. The table is Test mode's.

| Chapter | Locked | Why |
|---|---|---|
| ch1 | `*.add`, `*.chore.*.check`, `chore.*.log`, `chore.*.swap` | Chapter 1 is read-only. Adding the plants, logging the trash or swapping the vacuum here would cross later items before their task starts and lose that task's measures. |
| ch2 | `*.chore.vacuum.check`, `chore.vacuum.log`, `chore.*.swap` | Logging the vacuum hides Swap and makes chapter 3 impossible. Swapping the trash away means Maya can't check it off and the banner credits Jordan. Swapping the vacuum belongs to chapter 3. The trash check-off stays open (Review Focus 1 in the plan). |
| ch3 | `*.chore.vacuum.check`, `chore.vacuum.log` | Logging the vacuum instead of swapping it makes the chapter impossible. |
| ch4 | — | Nothing left can break. |

Also on every chapter start:
- **Back to Home.** The phone quietly returns to the Home tab with no sheet or detail open, and emits no events, so every task starts from the same screen and its optimal taps hold. (This also means chapter 4's "open the Hive tab" can't be missed by already being there.)
- **Goals met anyway are crossed.** If a chapter's goal is already true when it opens (only reachable through a resume or a future change to these locks), its item is crossed at once instead of waiting for an event that already happened.

---

## 7. Test mode experience

### 7.1 Flow

1. **Setup (facilitator, Inter, plain):** participant ID (pattern `P\d{2}`, warns if this browser already exported that ID — tracked in `localStorage`), facilitator name, note-taker name, device label (prefilled), sound on/off. "Start session" → cover page. Session clock starts on "open the notebook".
2. **Story:** chapters 1–4 as above, with quiz items.
3. **Survey (tester).**
4. **Thank-you (tester).**
5. **Facilitator wrap-up:** notes, summary, download.

Why ID at the start: every event carries it from the first tap; the file is named by it; no real names enter the file (consent/ethics).

### 7.2 Quizzes (the sticky note)

- A quiz item becomes active when it's the first uncrossed quiz on the page (action items before it don't block). Its line gets a small pencil "?" and a yellow sticky note slaps onto the pad (slight rotation, drop shadow) with the question, options (Radix RadioGroup styled as handwritten choices) or a one-line input, and a "that's it" button.
- **Correct:** sticky peels off with a little curl, the line is scribbled through.
- **Wrong:** sticky shakes gently; a red-pencil margin note in Gochi Hand appears next to it with **neutral** feedback that gives no hint, so the protocol's no-help rule holds (rotating lines like "not quite — have another look", "hmm, try again"). The wrong option is struck through lightly so it can't be re-picked. The attempt is recorded. Unlimited retries. `firstTryCorrect` is the primary comprehension metric.
- Short answers: validated by accepted keyword lists in `test/quizzes.ts`; trimmed, lowercased, simple typo tolerance (Levenshtein ≤ 1 on keywords ≥ 5 chars).
- While a sticky is open the phone stays fully usable (testers look at the app to answer).

### 7.3 Facilitator strip

Hidden; toggled by **Ctrl+Shift+H** (also Esc to close). A small dark pill docked bottom-right with:
- **Assisted** — marks the current task assisted (records time).
- **Skip task** — crosses all items in the current task as skipped and moves on.
- **Note** — quick text field; saves a timestamped note on the current task.
- **Restart session** — confirm dialog; keeps nothing.
- Current task + elapsed time (facilitator-only; never shown on the tester's view).

### 7.4 Survey (tester, ~1 minute)

On a fresh notepad page, Caveat headings, large tap targets. Scales and wording match interview Q1, Q5 and Q6 (1 = very hard … 5 = very easy), shown as five hex buttons; the interview then skips asking for these numbers and goes straight to "why":
1. How easy was it to tell what you could do in the app? (findEase)
2. How easy was it to log the chore as done? (logEase)
3. How easy was it to swap the chore with Jordan? (swapEase)
4. One word for Hivehold (optional, short text) (oneWord)
"Done" → thank-you.

### 7.5 Thank-you

Full shell celebration: notepad page "thank you, P03 — you were a great bee." (uses ID, not name), doodle bee, confetti. Small facilitator-only text button "continue (facilitator)" at the bottom. The ~10-minute interview happens while this page is up; the facilitator opens wrap-up afterwards.

### 7.6 Facilitator wrap-up and export

- Notes textarea (free text, appended to the file), plus the in-session timestamped notes listed read-only.
- Read-only summary table: per task — time, optimal vs on-path vs off-path taps, quiz first-try correct, outcome.
- **Download JSON** and **Download CSV** buttons (client-side `Blob` + `<a download>`). After download, a "Start next participant" button clears memory and returns to setup.

---

## 8. Data and export

### 8.1 Measures (per study task: T1, A1, T2, T3, T4)

- `startedAt` = chapter page shown (for A1 and T2, which share a chapter: A1 starts at chapter start; T2 starts when the banner first shows).
- `endedAt` = last item of that task crossed (or skipped).
- `timeMs`.
- `optimalTaps`, `observedTaps` (all taps attributed to the task), `onPathTaps`, `offPathTaps`, `deadTaps`, `lockedTaps`, `offPathScreens` (list of screens/tabs opened that weren't on-path, in order).
- T2 extras: `timeToFirstReactMs`, `logSource`, `bannerShownCount`, `snoozed`.
- Quizzes: attempts with answer, correct, `atMs`; `firstTryCorrect`.
- `outcome`: `completed` | `assisted` | `skipped`.

Taps that happen while a quiz sticky is open are still attributed to the task (looking at the app to answer is part of the task).

**Overlapping tasks (A1 and T2 in chapter 2).** Each event is attributed to exactly one task: if it is on-path for one of the active tasks, it goes to that task; otherwise it goes to the most recently started active task. A tap that's on-path for neither is off-path for that task. The facilitator strip's Assisted/Skip/Note act on the same "most recently started active task" and show which one it is.

### 8.2 File shape

File name: `hivehold_<participantId>_<YYYY-MM-DD>_<HHmm>.json` (and `.csv`).

```jsonc
{
  "schemaVersion": 1,
  "build": { "appVersion": "<git sha injected at build>", "mode": "test" },
  "session": {
    "participantId": "P03", "facilitator": "…", "noteTaker": "…", "device": "…",
    "startedAt": "ISO", "endedAt": "ISO", "durationMs": 0, "soundOn": false
  },
  "tasks": [
    { "id": "T2", "rq": ["RQ2"], "requirement": "B",
      "startedAt": "ISO", "timeMs": 0,
      "optimalTaps": 1, "observedTaps": 3, "onPathTaps": 2, "offPathTaps": 1,
      "deadTaps": 0, "lockedTaps": 0, "offPathScreens": ["calendar"],
      "outcome": "completed",
      "extras": { "timeToFirstReactMs": 0, "logSource": "banner", "bannerShownCount": 1, "snoozed": false },
      "quizzes": [ { "id": "reminder-meaning", "firstTryCorrect": true, "attempts": 1 } ],
      "notes": [ { "atMs": 0, "text": "…" } ] }
  ],
  "quizzes": [
    { "id": "late-whose", "taskId": "T1", "question": "…", "correctAnswer": "Sam · bathroom",
      "attempts": [ { "answer": "Maya · trash", "correct": false, "atMs": 0 } ] }
  ],
  "survey": { "findEase": 2, "logEase": 1, "swapEase": 3, "oneWord": "cute" },
  "facilitatorNotes": "…",
  "events": [
    { "t": 0, "type": "ui.tap", "chapter": "ch2", "task": "T2", "screen": "home",
      "target": "home.chore.trash.check", "onPath": true }
  ]
}
```

### 8.3 CSV

One row per task, columns in this order (matches the coding sheet, then extras): `participantId, taskId, rq, requirement, timeMs, lostIncidents (left blank for the note-taker to fill from the recording), optimalTaps, observedTaps, onPathTaps, offPathTaps, deadTaps, lockedTaps, offPathScreens (semicolon-joined), quizFirstTryCorrect (n/m), quizWrongAttempts, outcome, notes (semicolon-joined), findEase, logEase, swapEase`. Survey columns repeat on each row so a pivot by participant needs no join. Ten participants' CSVs concatenate into one sheet (header only once when pasted).

---

## 9. Present mode specifics

- Same shell, same story, action items only. No setup, survey, logger or export code in the bundle.
- Small handwritten controls on the desk under the notepad: **start over** (resets app + story) and a sound toggle.
- **Stuck?** pencil link under the current page: shows a one-line handwritten hint for the current item (hints live in chapter data as optional `hint` text, Present-only).
- Idle 90 s on the ending page → auto-reset to the cover (booth).
- Runs unattended on one laptop + HDMI monitor; must look right at 1920 × 1080 and 1440 × 900.

---

## 10. Layout and responsiveness

- **≥ 1100 px wide:** notepad left (~360 px, tilted −2°), phone centred, empty desk on the right (room for future Present-mode annotations). Phone scaled to ~88% of viewport height.
- **800–1099 px:** notepad narrower, overlaps the desk edge, phone shifts right.
- **< 800 px:** not supported for testing; shows the phone only with a slim notepad drawer at the top (good enough for someone opening the link on a phone).
- Performance target: first load < 1.5 s on a laptop over localhost/static hosting; 60 fps animations (animate transforms/opacity only; the scribble is an SVG path `pathLength` animation).

---

## 11. Shell details

- **Desk:** `desk` colour with subtle paper-fibre noise (tiny inline SVG `feTurbulence` or a small PNG) and a very faint embossed honeycomb pattern.
- **Notepad:** off-white, faint blue-grey ruled lines and a red margin line, torn top edge (SVG mask), soft shadow, −2° tilt.
- **Scribble:** a pre-drawn hand-scribble SVG path per line width (2–3 variants chosen at random), `graphite` stroke, drawn left→right over ~450 ms with a soft pencil sound (if sound on).
- **Page flip:** Motion 3D `rotateX` curl from the top binding (~700 ms), next page revealed underneath. Reduced motion: crossfade.
- **Celebrations:** per cross-off (scribble + tiny pencil tick sound), per chapter (page flip + Queen Bee reaction in the app), per story end (doodle bee + "bzzz!" + confetti).
- **Sound:** off by default; three short effects (pencil scribble, page turn, "bzzz!"). Files are small and bundled; they must be original or CC0.

---

## 12. Testing the prototype itself

- Unit (Vitest): story matchers cross the right items for given events; each chapter's locks block the out-of-order actions in §6.4; path tagger marks on/off-path correctly for each task; export JSON validates against a TypeScript type and the CSV has the documented columns; quiz short-answer validator.
- E2E (Playwright): (1) Test mode: setup P99 → complete all chapters on the optimal path → survey → notes → JSON download parsed and checked (5 tasks, offPathTaps 0, quizzes first-try correct). (2) Present mode: run through on the optimal path; assert no test-only module is in the built `index` bundle (check build manifest).
- Manual check: reduced-motion, 1440 × 900 and 1920 × 1080, offline (disable network after load).

---

## 13. Left to the builder

- Exact component breakdown, file names within the module layout, styling details within the tokens.
- Exact Queen Bee line copy beyond the examples (keep the voice rules).
- Static ledger rows and Buzz feed content (realistic, no lorem ipsum).
- Animation timings within the stated ranges.
- Choice between ESLint `no-restricted-imports` and `eslint-plugin-boundaries` for the dependency rule.
- Hosting (any static host or `vite preview` on the test laptop).

## 14. Decisions this spec makes on brief §8 open items

- Other housemates: **Sam** (violet) and **Priya** (sky).
- Honey pots: **dropped**; shared **hive health** plus individual **on-time streaks**, no leaderboard ranking.
- Bear: a paw-print doodle on the meter below 40% health only.
- IA: five tabs — Home, Hive, Calendar, Ledger, Buzz (§6.3).
- Persistence (D): ledger display only.
- Queen Bee: §5.4 and §5.6.
- Phone: iPhone 16 Pro proportions, hand-rolled (§5.1); page around it: desk + notepad (§11).
