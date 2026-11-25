# Hivehold Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Hivehold clickable prototype: an iPhone running the Hivehold app on a desk, a notepad that walks the player through a four-chapter story, and a separate Test mode that measures the usability study and exports JSON + CSV.

**Architecture:** One Vite project with two entry pages: `index.html` (Present) and `test.html` (Test). The shared core is `app/` (Hivehold inside the phone), `story/` (chapters as data + engine) and `shell/` (desk, notepad, phone frame). The app emits typed events on a one-way bus; the story engine and the Test layer subscribe. Nothing imports `test/` or `present/` except their own entry file, enforced by ESLint.

**Tech Stack:** Vite 8, React 19, TypeScript 5.9, Tailwind CSS 4 (`@tailwindcss/vite`), `motion` (`motion/react`), `zustand` 5, `canvas-confetti`, `@phosphor-icons/react`, `lucide-react`, `radix-ui`, Fontsource fonts, Vitest + Testing Library + jsdom, Playwright.

**Spec:** `docs/superpowers/specs/2026-11-24-hivehold-prototype-design.md` (read it; section numbers below refer to it).

## Global Constraints

- Project root: `prototypes/hivehold/`. All paths below are relative to it. All commands run from it.
- No backend, no network at runtime. Fonts are self-hosted via Fontsource; sounds are synthesized with Web Audio (no audio files). Must work offline after load.
- Name is **Hivehold** (never "Hive" or "HiveHold").
- `app/` may import only `events/` and its own files. `story/` may import `events/` and `app/`. `shell/` may import `app/`, `story/`, `events/`. Nothing imports `test/` except `src/entries/test.tsx`; nothing imports `present/` except `src/entries/present.tsx`.
- No `mode` / `isTest` flags inside `app/`, `story/` or `shell/` components. The story engine receives the mode once at init (it decides whether quiz items exist); the shell receives behaviour through props/slots.
- No realistic bee imagery: hexagons, dots, ovals, doodles only.
- Notepad copy never uses app labels ("Swap", "Log it", "Hive tab").
- Tester-facing screens never show timers, counts, or the word "wrong".
- Tokens (`@theme`): `paper #FFF8EC`, `ink #1F1A14`, `honey #FFC529`, `amber #FF8A1F`, `desk #E9E2D3`, `graphite #4A4540`, `redpencil #C8442F`, `late #E2483D`, `done #2FA36B`. Housemates: Maya `#F2705B`, Jordan `#1FA39A`, Sam `#8C6BE0`, Priya `#3D8BFD`; a colour is always paired with an initial.
- Fonts: Fredoka (app display), Nunito (app body), system SF stack → Inter (status bar), Caveat (notepad, min 22 px), Gochi Hand (red-pencil notes), Inter (facilitator/setup/survey labels).
- All motion goes through `motion/react` under `<MotionConfig reducedMotion="user">`; confetti uses `disableForReducedMotion: true`. Animate transforms/opacity only.
- Phone viewport is 393 × 852 pt, iPhone 16 Pro proportions, scaled with `transform: scale()` to ≤ 88% of viewport height, max scale 1.
- Realistic content only, no lorem ipsum.

## Review Focus

1. **Trash logged before the reminder shows** (tester checks it off on Home in chapter 2 before the banner). Expected: the reminder is cancelled, the bins item appears already crossed, the chapter can still finish, and T2 exports `bannerShownCount: 0`, `timeToFirstReactMs: null`, `logSource: "home"`. Test in Task 9 (story engine) and Task 13 (tracker).
2. **Swap sent to Sam or Priya first.** Expected: scripted decline after ~3 s, the vacuum stays Maya's, the "make sure it went through" item stays open, the tester can swap again with Jordan, the decline taps count as off-path for T3. Tests in Task 5 (store) and Task 13 (tracker).
3. **Page refresh mid-session in Test mode.** Expected: setup shows "Resume P03?"; resuming restores app, story and log and re-runs the current chapter's `enter` so a pending reminder re-arms. Test in Task 16.
4. **Short-answer quiz with odd input** ("  BINS ", "garbge", empty string). Expected: trimmed/lowercased match passes, one-letter typo on a ≥5-char keyword passes, empty input is ignored (no attempt recorded). Test in Task 14.
5. **Facilitator presses Skip during chapter 2 while A1 and T2 overlap.** Expected: Skip acts on the most recently started active task only, and that task's outcome is `skipped` while the other keeps running. Test in Task 13.
6. **Out-of-order actions** (spec §6.4): logging the vacuum before chapter 3 is over, swapping the trash, or adding the plants / logging the trash in chapter 1. Expected: each is locked (wiggle, Queen bubble, `locked.tapped`), nothing in the app changes, and no later item gets crossed early. Every chapter starts on Home. Test in Task 11a; the `hive-trend` answer key follows hive health (Task 14).

---

## File Structure

```
prototypes/hivehold/
  index.html, test.html              # two entry pages
  vite.config.ts, vitest.config.ts, playwright.config.ts, eslint.config.js, tsconfig.json, package.json
  scripts/check-bundle.mjs           # asserts no test-layer code in the Present bundle
  src/
    styles.css                       # Tailwind import, @theme tokens, font imports, base styles
    events/
      types.ts                       # AppEvent, StoryEvent, BusEvent unions + id types
      bus.ts                         # emit / subscribe
    app/
      types.ts                       # PersonId, Day, Chore, Person, Clock, Screen, Notification…
      seed.ts                        # study starting state (§6.1)
      rules.ts                       # pure: healthBand, choreStatus, isOnTime, dayIndex
      store.ts                       # useApp (zustand): state + actions, emits events
      reminders.ts                   # startTrashReminder / stopTrashReminder (timers)
      track.tsx                      # Tappable, useTrack, DeadTapCatcher
      HiveholdApp.tsx                # root inside the phone: tab bar + screen stack + sheets + banners
      components/                    # QueenBee, HexAvatar, HiveMeter, StreakBadge, ChunkyButton, ChoreRow, LockedBubble, TabBar
      screens/                       # Home, Hive, ChoreDetail, Calendar, Ledger, Buzz
      sheets/                        # AddChoreSheet, SwapSheet, Sheet (shared container)
      notifications/                 # Banner, BannerStack
      celebrate.ts                   # hexConfetti()
    story/
      types.ts                       # Chapter, Item, Mode
      chapters.ts                    # the four chapters (§6.2) as data
      engine.ts                      # useStory store: init, handle events, cross, reveal, flip
    shell/
      Shell.tsx                      # desk layout with slots
      Desk.tsx, Notepad.tsx, NoteLine.tsx, Scribble.tsx, PageFlip.tsx, CoverPage.tsx, EndingPage.tsx, DoodleBee.tsx
      phone/PhoneFrame.tsx, phone/StatusBar.tsx, phone/useFitScale.ts
      sound.ts                       # synthesized scribble / page / bzzz, muted by default
    present/
      PresentApp.tsx, PresentControls.tsx, StuckHint.tsx, useIdleReset.ts, useNudge.ts
    test/
      marker.ts                      # TEST_LAYER_MARKER
      tasks.ts                       # TaskDef per study task: routes, optimal taps, start rules
      tracker.ts                     # pure attribution + per-task summaries
      quizzes.ts, checkAnswer.ts
      session.ts                     # useSession store (meta, phase, log, attempts, survey, notes)
      persist.ts                     # sessionStorage snapshot + resume; exported-IDs list
      export.ts                      # buildExport, toCsv, fileName, downloadText
      ui/ Setup.tsx, TestItem.tsx, StickyQuiz.tsx, FacilitatorStrip.tsx, Survey.tsx, Thanks.tsx, WrapUp.tsx
      TestApp.tsx
    entries/present.tsx, entries/test.tsx
  tests/                             # Vitest unit/component tests mirror src/ paths
  e2e/ present.spec.ts, test-mode.spec.ts
```

### Tap target ids (shared vocabulary)

Every interactive element gets a stable dotted id. Tasks 6–8 must use exactly these; Task 12 routes match them by prefix (`*` = any suffix).

| Area | Ids |
|---|---|
| Tab bar | `tab.home`, `tab.hive`, `tab.calendar`, `tab.ledger`, `tab.buzz` |
| Home | `home.meter`, `home.add`, `home.chore.<choreId>.open`, `home.chore.<choreId>.check` |
| Hive | `hive.meter`, `hive.add`, `hive.person.<personId>`, `hive.chore.<choreId>.open`, `hive.chore.<choreId>.check` |
| Chore detail | `chore.<choreId>.log`, `chore.<choreId>.swap`, `chore.back` |
| Add sheet | `add.name`, `add.suggest.<slug>`, `add.day.<Day>`, `add.owner.<personId>`, `add.save`, `add.cancel` |
| Swap sheet | `swap.person.<personId>`, `swap.offer.dishes`, `swap.offer.none`, `swap.send`, `swap.cancel` |
| Banners | `banner.<notifId>.open`, `banner.<notifId>.log`, `banner.<notifId>.snooze`, `banner.<notifId>.swap` |
| Shallow tabs | `calendar.*`, `ledger.*`, `buzz.*` (any id; all locked) |

Chore ids: `trash`, `bathroom`, `vacuum`, `counters`, `dishes`, `fridge`, `mop`, `recycling`; added chores get `added-<n>`.

---

### Task 1: Project scaffold, tokens, fonts, lint boundaries

**Files:**
- Create: `package.json`, `index.html`, `test.html`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `eslint.config.js`, `src/styles.css`, `src/entries/present.tsx`, `src/entries/test.tsx`, `src/test/marker.ts`, `tests/setup.ts`, `tests/smoke.test.ts`, `.gitignore`
- Modify: none

**Interfaces:**
- Produces: path alias `@/` → `src/`; npm scripts `dev`, `build`, `preview`, `test`, `lint`, `e2e`, `check:bundle`; global `__APP_VERSION__: string` (short git sha, `"dev"` if git fails); `TEST_LAYER_MARKER = "__HIVEHOLD_TEST_LAYER__"` exported from `src/test/marker.ts`.

- [ ] **Step 1: Create the Vite project files.** Dependencies: `react@^19 react-dom@^19 zustand@^5 motion@^14 canvas-confetti@^1.9 @phosphor-icons/react@^2 lucide-react radix-ui @fontsource-variable/fredoka @fontsource-variable/nunito @fontsource-variable/inter @fontsource-variable/caveat @fontsource/gochi-hand`. Dev: `vite@^8 @vitejs/plugin-react tailwindcss@^4 @tailwindcss/vite@^4 typescript@~5.9 @types/react @types/react-dom @types/canvas-confetti vitest @testing-library/react @testing-library/user-event @testing-library/jest-dom jsdom @playwright/test eslint typescript-eslint eslint-plugin-react-hooks`.
  - `vite.config.ts`: plugins react + tailwind; `build.manifest: true`; `build.rollupOptions.input: { index: 'index.html', test: 'test.html' }`; `define: { __APP_VERSION__ }` from `git rev-parse --short HEAD`.
  - `index.html` mounts `src/entries/present.tsx`; `test.html` mounts `src/entries/test.tsx`. Both `<title>Hivehold</title>`; test page `<title>Hivehold · Study</title>`.
  - `src/styles.css`: `@import "tailwindcss";`, the font imports, an `@theme` block with the Global Constraints colour tokens as `--color-*`, and font families `--font-display` (Fredoka), `--font-body` (Nunito), `--font-hand` (Caveat), `--font-pencil` (Gochi Hand), `--font-ui` (Inter), `--font-ios` (`-apple-system, "SF Pro Text", "Inter Variable", sans-serif`).
  - Entries render a placeholder `<h1>` for now.
- [ ] **Step 2: Add the boundary rule** in `eslint.config.js` using `no-restricted-imports` overrides: files in `src/app/**` may not import `@/story/*`, `@/shell/*`, `@/test/*`, `@/present/*`; `src/story/**` may not import `@/shell/*`, `@/test/*`, `@/present/*`; `src/shell/**` may not import `@/test/*`, `@/present/*`; `src/present/**` may not import `@/test/*`; `src/test/**` may not import `@/present/*`. Relative imports that cross folders are also forbidden (`../*/` patterns for those folders).
- [ ] **Step 3: Write the smoke test** `tests/smoke.test.ts`: `expect(TEST_LAYER_MARKER).toBe('__HIVEHOLD_TEST_LAYER__')`. `vitest.config.ts` uses jsdom and `tests/setup.ts` (imports `@testing-library/jest-dom/vitest`).
- [ ] **Step 4: Verify.** Run `npm install && npm test && npm run lint && npm run build`. Expected: 1 test passes, lint clean, `dist/index.html` and `dist/test.html` both exist.
- [ ] **Step 5: Commit** — `git add prototypes/hivehold && git commit -m "feat(hivehold): scaffold Vite multi-page project with tokens and lint boundaries"`

---

### Task 2: Event bus and event types

**Files:**
- Create: `src/events/types.ts`, `src/events/bus.ts`
- Test: `tests/events/bus.test.ts`

**Interfaces:**
- Produces:
```ts
// src/events/types.ts
export type PersonId = 'maya' | 'jordan' | 'sam' | 'priya';
export type Day = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type TabId = 'home' | 'hive' | 'calendar' | 'ledger' | 'buzz';
export type ScreenId = TabId | 'chore';
export type SheetId = 'add' | 'swap';
export type LogSource = 'banner' | 'home' | 'detail' | 'hive';
export type AppEvent =
  | { type: 'chore.logged'; choreId: string; source: LogSource; onTime: boolean }
  | { type: 'chore.added'; choreId: string; name: string; day: Day; owner: PersonId }
  | { type: 'swap.requested'; choreId: string; to: PersonId; offer: 'dishes' | null }
  | { type: 'swap.accepted'; choreId: string; by: PersonId }
  | { type: 'swap.declined'; choreId: string; by: PersonId }
  | { type: 'notification.shown'; id: string }
  | { type: 'notification.action'; id: string; action: 'log' | 'snooze' | 'swap' }
  | { type: 'notification.dismissed'; id: string }
  | { type: 'sheet.opened' | 'sheet.closed'; id: SheetId }
  | { type: 'screen.opened'; screen: ScreenId; via: 'push' | 'pop' | 'tab'; choreId?: string }
  | { type: 'tab.selected'; tab: TabId }
  | { type: 'locked.tapped'; target: string }
  | { type: 'ui.tap'; target: string; screen: ScreenId }
  | { type: 'ui.deadTap'; screen: ScreenId; x: number; y: number };
export type StoryEvent =
  | { type: 'story.chapterStarted'; chapterId: string }
  | { type: 'story.itemRevealed'; itemId: string }
  | { type: 'story.itemCrossed'; itemId: string; taskId: string; how: 'done' | 'skipped' }
  | { type: 'story.chapterEnded'; chapterId: string }
  | { type: 'story.ended' };
export type BusEvent = AppEvent | StoryEvent;
```
```ts
// src/events/bus.ts
export function emit(e: BusEvent): void;
export function subscribe(fn: (e: BusEvent) => void): () => void; // returns unsubscribe
```
(A `Set` of listeners; mitt adds nothing for a single channel. Listeners are called synchronously in subscription order; a throwing listener must not stop the others — catch and `console.error`.)

- [ ] **Step 1: Write the failing tests** — `delivers events to every subscriber in order`, `unsubscribe stops delivery`, `a throwing listener does not block later listeners`.
- [ ] **Step 2: Run** `npx vitest run tests/events` — Expected: FAIL (module not found).
- [ ] **Step 3: Implement** `types.ts` and `bus.ts` as above.
- [ ] **Step 4: Run** `npx vitest run tests/events` — Expected: 3 pass.
- [ ] **Step 5: Commit** — `feat(hivehold): typed one-way event bus`

---

### Task 3: App domain types, seed and rules

**Files:**
- Create: `src/app/types.ts`, `src/app/seed.ts`, `src/app/rules.ts`
- Test: `tests/app/rules.test.ts`, `tests/app/seed.test.ts`

**Interfaces:**
- Consumes: id types from `@/events/types`.
- Produces:
```ts
// src/app/types.ts
export type Person = { id: PersonId; name: string; initial: string; color: string; streak: number; availability: Partial<Record<Day, 'free' | 'busy' | 'away'>> };
export type Chore = { id: string; name: string; owner: PersonId; day: Day; dueTime?: string; doneAt?: Clock; coveredFor?: PersonId };
export type Clock = { day: Day; time: string }; // time "H:MM" 24h, e.g. "18:40"; displayed 12h in the status bar
export type Screen = { id: ScreenId; choreId?: string };
export type Notification = { id: string; kind: 'trash' | 'swap-accepted' | 'swap-declined'; title: string; body: string; actions: ('log' | 'snooze' | 'swap')[]; collapsed: boolean };
export type LedgerRow = { id: string; who: PersonId; what: string; when: string; onBehalfOf?: PersonId };
export type QueenMood = 'neutral' | 'cheerful' | 'proud' | 'concerned' | 'sleepy';
export type ChoreStatus = 'done' | 'late' | 'today' | 'upcoming';
```
```ts
// src/app/rules.ts
export const HEALTH_START = 68;
export const HEALTH_LOG_ON_TIME = 6;
export const HEALTH_SWAP_ACCEPTED = 2;
export function healthBand(h: number): 'Thriving' | 'Buzzing' | 'Drowsy' | 'Wilting'; // ≥80, 60–79, 40–59, <40
export function dayIndex(d: Day): number; // Mon=0 … Sun=6
export function choreStatus(c: Chore, now: Clock): ChoreStatus;
export function lateDays(c: Chore, now: Clock): number; // 0 unless late
export function isOnTime(c: Chore, now: Clock): boolean; // now.day <= c.day (and before dueTime on the due day)
```
```ts
// src/app/seed.ts
export function seed(): { people: Person[]; chores: Chore[]; health: number; clock: Clock; ledger: LedgerRow[] };
```
Seed values (§6.1): clock `{ day: 'Wed', time: '8:15' }`; health 68; streaks Maya 6, Jordan 3, Sam 0, Priya 4; availability Fri: Jordan `free`, Sam `busy`, Priya `away` (Priya `away` Mon–Wed too). Chores: `trash` "Take out trash & recycling" Maya Wed dueTime "21:00"; `bathroom` "Clean bathroom" Sam Tue; `vacuum` "Vacuum living room" Maya Fri; `counters` "Wipe kitchen counters" Jordan Wed doneAt `{Wed, 7:50}`; `dishes` "Dishes (weeknights)" Jordan Thu; `fridge` "Clean out fridge" Priya Sat; `mop` "Mop kitchen floor" Sam Sun; `recycling` "Recycling sort" Priya Sun. Ledger: ~10 realistic static rows from the past week (builder writes), including one "on X's behalf" row.

- [ ] **Step 1: Write failing tests** — `healthBand(80)='Thriving'`, `(79)='Buzzing'`, `(60)='Buzzing'`, `(59)='Drowsy'`, `(39)='Wilting'`; `choreStatus(bathroom, Wed 8:15)='late'` and `lateDays=1`, on Thu `lateDays=2`; `choreStatus(trash, Wed)='today'`; `choreStatus(counters)='done'`; `isOnTime(trash, {Wed,'18:40'})=true`, `isOnTime(trash, {Wed,'21:30'})=false`; seed test: 4 people, 8 chores, health 68, exactly one late chore at the seed clock (`bathroom`), no chore named like /plant/i.
- [ ] **Step 2: Run** `npx vitest run tests/app` — Expected: FAIL.
- [ ] **Step 3: Implement** the three files.
- [ ] **Step 4: Run** — Expected: all pass.
- [ ] **Step 5: Commit** — `feat(hivehold): app domain types, seed state and rules`

---

### Task 4: App store, navigation, locked taps and tracking helpers

**Files:**
- Create: `src/app/store.ts`, `src/app/track.tsx`
- Test: `tests/app/store.nav.test.ts`, `tests/app/track.test.tsx`

**Interfaces:**
- Consumes: Task 2 bus, Task 3 types/seed/rules.
- Produces:
```ts
// src/app/store.ts
type AppState = ReturnType<typeof seed> & {
  tab: TabId; stack: Screen[];            // stack[0] is the tab root
  sheet: { id: SheetId; choreId?: string } | null;
  notifications: Notification[];
  pendingSwap: { choreId: string; to: PersonId; offer: 'dishes' | null; status: 'waiting' | 'declined' } | null;
  queen: { line: string; mood: QueenMood };
  lockedBubble: { target: string; at: number } | null;
};
type AppActions = {
  selectTab(tab: TabId): void;            // emits tab.selected + screen.opened(via 'tab'); resets stack
  push(s: Screen): void;                  // emits screen.opened(via 'push', choreId)
  pop(): void;                            // emits screen.opened(via 'pop') for the revealed screen
  openSheet(id: SheetId, choreId?: string): void; closeSheet(): void; // emit sheet.opened/closed
  tapLocked(target: string): void;        // sets lockedBubble, emits locked.tapped
  setClock(c: Clock): void;
  setQueen(line: string, mood: QueenMood): void;
  reset(): void;                          // re-seed, clear timers, no events
};
export const useApp: UseBoundStore<StoreApi<AppState & AppActions>>;
export const currentScreen: (s: AppState) => Screen;
```
```tsx
// src/app/track.tsx
export function useTrack(): (target: string) => void; // emits ui.tap with currentScreen
export function Tappable(props: { id: string; locked?: boolean; onTap?: () => void; className?: string; children: ReactNode; as?: 'button' | 'div' }): JSX.Element;
// emits ui.tap {target:id}; if locked: calls tapLocked(id) and plays a wiggle, never onTap
export function DeadTapCatcher(props: { children: ReactNode }): JSX.Element;
// pointerdown on an element with no [data-tap] ancestor → ui.deadTap with coordinates relative to the screen
```
`Tappable` renders `data-tap={id}` so `DeadTapCatcher` can tell live from dead taps.

- [ ] **Step 1: Write failing tests** — nav: `selectTab('hive')` emits `tab.selected` then `screen.opened {screen:'hive', via:'tab'}` and stack length 1; `push({id:'chore', choreId:'vacuum'})` then `pop()` emits `screen.opened {via:'pop', screen:'home'}`; `tapLocked('buzz.concern')` emits `locked.tapped` and sets `lockedBubble`; `reset()` restores seed health 68 and tab `home`. Track: clicking `<Tappable id="x">` emits `ui.tap {target:'x'}`; locked Tappable emits `ui.tap` and `locked.tapped` and does not call `onTap`; clicking plain text inside `DeadTapCatcher` emits `ui.deadTap`, clicking a Tappable does not.
- [ ] **Step 2: Run** `npx vitest run tests/app/store.nav.test.ts tests/app/track.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement.** Store actions emit after `set()`. Locked bubble auto-clears after 2.2 s.
- [ ] **Step 4: Run** — Expected: pass.
- [ ] **Step 5: Commit** — `feat(hivehold): app store navigation and tap tracking`

---

### Task 5: Chore actions, swaps and the trash reminder

**Files:**
- Modify: `src/app/store.ts`
- Create: `src/app/reminders.ts`
- Test: `tests/app/store.chores.test.ts`, `tests/app/reminders.test.ts`

**Interfaces:**
- Consumes: Task 4 store.
- Produces (added to `AppActions`):
```ts
logChore(choreId: string, source: LogSource): void;
// sets doneAt=clock; onTime → health += 6, owner streak += 1; late → streak = 0;
// appends ledger row; queen 'proud' "On time. The hive hums."; dismisses trash notifications; emits chore.logged
addChore(input: { name: string; day: Day; owner: PersonId }): string; // id 'added-<n>', emits chore.added
requestSwap(choreId: string, to: PersonId, offer: 'dishes' | null): void;
// emits swap.requested; pendingSwap waiting; after SWAP_REPLY_MS:
//   to==='jordan' → owner=jordan, coveredFor=maya, health += 2, ledger "Jordan covers Vacuum · on Maya's behalf",
//                   if offer==='dishes' dishes.owner=maya; notification swap-accepted "Jordan accepted 🎉" / "Jordan's got Friday's vacuuming.";
//                   queen 'cheerful'; emits swap.accepted; pendingSwap=null
//   otherwise     → notification swap-declined "<Name> can't this time"; pendingSwap.status 'declined'; emits swap.declined
showNotification(n: Notification): void;   // emits notification.shown
notificationAction(id: string, action: 'log' | 'snooze' | 'swap'): void; // emits notification.action; 'log' → logChore('trash','banner'); 'swap' on trash → tapLocked(`banner.${id}.swap`)
dismissNotification(id: string): void;     // emits notification.dismissed
collapseNotification(id: string): void;
```
```ts
// src/app/reminders.ts
export const SWAP_REPLY_MS = 3000;
export const REMINDER = { afterSheetMs: 5000, fallbackMs: 20000, repeatMs: 30000, snoozeMs: 20000, collapseMs: 8000 };
export function startTrashReminder(): () => void; // returns stop
```
`startTrashReminder` subscribes to the bus: on `sheet.opened {id:'add'}` it schedules the first banner in 5 s; independently a 20 s fallback timer. First one to fire shows the `trash` notification (title "Bins night 🗑️", body "Pickup is tomorrow at 7 am. Log it once they're out.", actions log/snooze/swap). It collapses after 8 s, and re-shows every 30 s until `chore.logged {choreId:'trash'}`. Snooze → dismiss, re-show once after 20 s, then resume the 30 s cycle. Logging trash at any time (including before the first banner) stops all timers. `reset()` and `stop()` clear timers.

- [ ] **Step 1: Write failing tests** (use `vi.useFakeTimers()`): `logChore('trash','home')` at Wed 18:40 → health 74, Maya streak 7, event `onTime:true`; swap path: `requestSwap('vacuum','jordan',null)`, advance 3000 → vacuum owner `jordan`, health 76, `swap.accepted` emitted, ledger contains "on Maya's behalf"; `requestSwap('vacuum','sam',null)` → after 3000 owner still `maya`, `swap.declined`, then `requestSwap('vacuum','jordan','dishes')` succeeds and `dishes.owner==='maya'`. Reminder: after `start`, emitting `sheet.opened add` and advancing 5000 shows `trash` once; advancing 30000 shows it again; `logChore('trash',…)` then advancing 60000 shows nothing new; with no sheet, banner shows at 20000; logging trash at 10000 (before any banner) → nothing ever shows; snooze → re-shown after 20000.
- [ ] **Step 2: Run** `npx vitest run tests/app` — Expected: new tests FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — Expected: all pass.
- [ ] **Step 5: Commit** — `feat(hivehold): chore logging, swaps and trash reminder`

---

### Task 6: Phone frame, status bar and brand components

**Files:**
- Create: `src/shell/phone/PhoneFrame.tsx`, `src/shell/phone/StatusBar.tsx`, `src/shell/phone/useFitScale.ts`, `src/app/components/{QueenBee,HexAvatar,HiveMeter,StreakBadge,ChunkyButton,LockedBubble,TabBar}.tsx`, `src/app/celebrate.ts`
- Test: `tests/shell/statusbar.test.tsx`, `tests/app/components.test.tsx`

**Interfaces:**
- Produces:
  - `PhoneFrame({ children, clock: Clock })` — 393 × 852 screen, ~55 px radius, off-black titanium bezel with 1 px lighter rim, side buttons, Dynamic Island (126 × 37, 11 px from top), home indicator; screen is `position: relative; overflow: hidden` so sheets and banners stay inside. Applies `useFitScale()`.
  - `useFitScale(): number` — `min(1, 0.88 * innerHeight / frameHeight)`, updates on resize.
  - `StatusBar({ clock })` — 12 h time (`'18:40'` → `6:40`), signal/Wi-Fi/battery glyphs, `font-ios`.
  - `QueenBee({ mood: QueenMood; size?: number })` — SVG per spec §5.4: rounded-hex honey body, two ink bands, dot eyes, cheek, three-point crown, two translucent oval wings; mood changes eyes/mouth/brows only; idle bob (Motion).
  - `HexAvatar({ person: Person; size?: number; antennae?: boolean })` — rounded hexagon in person colour with initial; antennae = two dots.
  - `HiveMeter({ health: number; start: number; id: 'home.meter' | 'hive.meter' })` — 7-cell honeycomb filling proportionally with a honey-pour animation, `NN%` + band word, delta chip "▲ 8 since Wed morning" (hidden when delta 0; "▼" when negative); paw-print doodle when `health < 40`. Wrapped in `Tappable` with its id; tap shows a Queen explainer bubble ("This is the hive's health. Chores done on time fill it up.").
  - `StreakBadge({ streak: number })` — flame + number; pops on change.
  - `ChunkyButton` — 2 px ink outline, `0 3px 0 ink` shadow, presses down 3 px.
  - `LockedBubble()` — reads `lockedBubble` from the store; Queen speech bubble "This part of the hive is still being built."
  - `TabBar()` — five tabs (Home, Hive, Calendar, Ledger, Buzz) with Phosphor icons in hex pads when active; tap ids `tab.<id>`.
  - `hexConfetti(): void` — canvas-confetti with a hexagon `shapeFromPath`, honey/amber/paper colours, `disableForReducedMotion: true`.

- [ ] **Step 1: Write failing tests** — StatusBar shows `6:40` for `{Wed,'18:40'}` and `8:15` for `{Wed,'8:15'}`; HiveMeter with 76/68 shows "76%", "Buzzing", "▲ 8 since Wed morning"; with 68/68 no chip; with 35 shows the paw element (`data-testid="bear-paw"`); TabBar click on Hive calls `selectTab('hive')`.
- [ ] **Step 2: Run** `npx vitest run tests/shell tests/app/components.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — Expected: pass. Also run `npm run dev` and render the frame + components in `entries/present.tsx` temporarily; check by eye at 1440 × 900 that the phone looks like a modern iPhone and fits.
- [ ] **Step 5: Commit** — `feat(hivehold): phone frame, status bar and brand components`

---

### Task 7: Home, Hive and chore detail screens

**Files:**
- Create: `src/app/HiveholdApp.tsx`, `src/app/components/ChoreRow.tsx`, `src/app/screens/{Home,Hive,ChoreDetail}.tsx`
- Test: `tests/app/screens.test.tsx`

**Interfaces:**
- Consumes: Tasks 4–6.
- Produces: `HiveholdApp()` — renders `DeadTapCatcher` → current screen (AnimatePresence, iOS push/pop slide; tab switch crossfade) + `TabBar` + sheets layer + banners layer + `LockedBubble`. `ChoreRow({ chore, prefix: 'home' | 'hive' })` — hex checkbox (`<prefix>.chore.<id>.check`, only for Maya's undone chores; check calls `logChore(id, prefix)`) and the row body (`<prefix>.chore.<id>.open` → `push({id:'chore', choreId})`); late rows show a red "1 day late" badge, done rows show done green and strikethrough; owner HexAvatar always visible.
  - **Home** (§6.3): Queen line + small QueenBee, HiveMeter, Maya's StreakBadge, Maya's chores grouped **Late / Today / This week** (empty groups hidden), a "Running late in the house" row for other people's late chores (so T1 is answerable from Home), "+" (`home.add` → `openSheet('add')`). Profile avatar and settings gear are locked (`home.profile`, `home.settings`).
  - **Hive**: HiveMeter, then one card per housemate: HexAvatar with antennae, name, StreakBadge, their undone chores as ChoreRows (prefix `hive`) with late badges; "+" (`hive.add`). Cards are not sorted by streak (seed order Maya, Jordan, Sam, Priya). `hive.person.*` is locked.
  - **ChoreDetail**: name, owner, due day/time, status; for Maya's undone chores a **Log done** ChunkyButton (`chore.<id>.log` → `logChore(id,'detail')`, then pop) and a **Swap** button (`chore.<id>.swap` → `openSheet('swap', id)`); back (`chore.back`). When `pendingSwap` targets this chore: "Waiting for Jordan…" with a pulsing hex.
  - Check-off animation: checkbox morphs to a filled hex with a bounce; row animates out of its group (`layout`).

- [ ] **Step 1: Write failing tests** — Home at seed shows "Take out trash & recycling" under Today and "Clean bathroom" with "1 day late"; clicking `home.chore.trash.check` emits `chore.logged {source:'home'}` and the row shows done; clicking `home.chore.vacuum.open` shows ChoreDetail with a Swap button; on Hive, Sam's card shows the late bathroom; clicking `home.settings` emits `locked.tapped` and does not navigate.
- [ ] **Step 2: Run** `npx vitest run tests/app/screens.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — Expected: pass.
- [ ] **Step 5: Commit** — `feat(hivehold): home, hive and chore detail screens`

---

### Task 8: Sheets, banners and shallow tabs

**Files:**
- Create: `src/app/sheets/{Sheet,AddChoreSheet,SwapSheet}.tsx`, `src/app/notifications/{Banner,BannerStack}.tsx`, `src/app/screens/{Calendar,Ledger,Buzz}.tsx`
- Modify: `src/app/HiveholdApp.tsx`
- Test: `tests/app/flows.test.tsx`

**Interfaces:**
- Consumes: Tasks 4–7.
- Produces:
  - `Sheet({ id, title, children })` — Motion bottom sheet inside the phone screen, spring in, drag-down or `*.cancel` to close.
  - **AddChoreSheet**: name input (`add.name`), suggestion chips "Water plants", "Take out compost", "Clean oven" (`add.suggest.water-plants` etc. — fill the name), day chips from the clock's next day through Sun — never a day already past this week, since a chore has no week and an earlier day would be late (`add.day.<Day>`, default none selected), owner HexAvatars (`add.owner.<id>`, default Maya), **Save** (`add.save`, disabled until name + day) → `addChore` + close + Queen cheerful "Added. The hive thanks you."
  - **SwapSheet** "Who can cover?": a hex card per other housemate with availability chip for the chore's day ("Free Fri", "Busy Fri", "Away") (`swap.person.<id>`); "Offer in return" chips "Jordan's Thu dishes" (`swap.offer.dishes`, only shown when Jordan is picked) / "Nothing, just a favour" (`swap.offer.none`, default); **Send request** (`swap.send`) → `requestSwap` + close. Optimal path is row → Swap → Jordan → Send (4 taps).
  - **Banner**: iOS-style notification over the top of the screen (below the Dynamic Island): Queen icon, "Hivehold · now", title, body, action buttons Log it / Snooze 30 min / Ask to swap (`banner.<id>.log|snooze|swap`). Collapsed state is a slim stacked pill (`banner.<id>.open` expands). Swap-result banners have no actions and auto-dismiss after 4 s. On `swap.accepted`, call `hexConfetti()`.
  - **Calendar** (display only): Mon–Sun strip with per-person coloured dots and initials, today highlighted, list of today's chores. Everything is `Tappable locked` with `calendar.*` ids.
  - **Ledger** (display only): static seed rows + live rows; rows `ledger.row.<id>` locked.
  - **Buzz** (display only): scripted Queen notes (3–4 realistic lines) and a **Raise a concern** ChunkyButton `buzz.concern` locked.

- [ ] **Step 1: Write failing tests** — add flow: `home.add` → `add.suggest.water-plants` → `add.day.Thu` → `add.save` emits `chore.added {name:'Water plants', day:'Thu', owner:'maya'}` (4 taps); swap flow with fake timers: open vacuum → `chore.vacuum.swap` → `swap.person.jordan` → `swap.send`, advance 3000 → banner text "Jordan accepted" visible; showing the trash notification renders three actions and clicking `banner.trash.log` emits `chore.logged {source:'banner'}`; clicking `banner.trash.swap` emits `locked.tapped`; `buzz.concern` emits `locked.tapped`.
- [ ] **Step 2: Run** `npx vitest run tests/app/flows.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test` — Expected: all pass.
- [ ] **Step 5: Commit** — `feat(hivehold): add-chore and swap sheets, banners and shallow tabs`

---

### Task 9: Story types, chapters and engine

**Files:**
- Create: `src/story/types.ts`, `src/story/chapters.ts`, `src/story/engine.ts`
- Test: `tests/story/engine.test.ts`

**Interfaces:**
- Consumes: bus, `useApp` (for `setClock`, `startTrashReminder`), app types.
- Produces:
```ts
// src/story/types.ts
export type Mode = 'present' | 'test';
export type ActionItem = { kind: 'action'; id: string; text: string; taskId: string; hint?: string;
  done: (e: BusEvent) => boolean; hiddenUntil?: (e: BusEvent) => boolean; after?: string };
export type QuizItem = { kind: 'quiz'; id: string; text: string; taskId: string; quizId: string; after?: string;
  presentAlt?: Omit<ActionItem, 'kind' | 'id' | 'text' | 'taskId'> & { text?: string } };
export type Item = ActionItem | QuizItem;
export type Chapter = { id: 'ch1' | 'ch2' | 'ch3' | 'ch4'; taskIds: string[]; title: string; situation: string;
  clock: Clock; enter?: () => (() => void) | void; items: Item[] };
```
```ts
// src/story/engine.ts
export const FLIP_DELAY_MS = 900; export const FLIP_MS = 700;
type StoryState = { mode: Mode; phase: 'cover' | 'chapter' | 'flipping' | 'ending'; index: number;
  items: Item[]; crossed: Record<string, 'done' | 'skipped'>; revealed: Record<string, boolean> };
export const useStory: UseBoundStore<…StoryState & {
  init(mode: Mode, chapters?: Chapter[]): void;  // resolves items per mode, subscribes to bus
  begin(): void;                                  // cover → ch1
  cross(itemId: string, how?: 'done' | 'skipped'): void; // used by the test layer for quizzes and Skip
  restart(): void;                                // app.reset() + back to cover
  jumpTo(index: number): void;                    // used by resume
}>;
export function resolveItems(ch: Chapter, mode: Mode): Item[];
export function visibleItems(s: StoryState): Item[];
```
Rules:
- `resolveItems`: in `test` keep all items; in `present` replace each quiz with an action item built from `presentAlt` (same id and text unless `presentAlt.text`), drop quizzes without `presentAlt`.
- Each bus event is checked against open, unblocked action items (`after` item must be crossed). A matching item is crossed and `story.itemCrossed` is emitted.
- Hidden items (`hiddenUntil`) are not visible until the predicate matches **or** their `done` predicate matches (then reveal and cross immediately — Review Focus 1).
- Chapter start: `setClock(ch.clock)`, run `enter` (keep its cleanup), emit `story.chapterStarted`. When every item is crossed: wait `FLIP_DELAY_MS`, phase `flipping` for `FLIP_MS`, run cleanup, emit `story.chapterEnded`, start the next chapter; after ch4 → phase `ending`, emit `story.ended`.
- `chapters.ts` copies §6.2 exactly: titles, situations, item texts, clocks (`8:15`, `18:40`, `21:05`, Thu `19:30`), task ids (`ch1: T1`, `ch2: A1,T2`, `ch3: T3`, `ch4: T4`), quiz ids (`late-whose`, `today-mine`, `hive-overall`, `reminder-meaning`, `vacuum-who`, `still-late`, `longest-streak`, `hive-trend`), presentAlts (ch1: `screen.opened` chore `bathroom`; `screen.opened` chore `trash`; `ui.tap` target `home.meter|hive.meter`; ch4 still-late: `screen.opened` chore `bathroom`). Matchers: plants = `chore.added` with `/plant/i` and day `Thu`; bins = `chore.logged` trash, hiddenUntil `notification.shown` id `trash`; ch3 cover = `swap.requested` vacuum; through = `swap.accepted` vacuum; ch4 catch-up = `tab.selected` hive. `after`: reminder-meaning after bins; vacuum-who after through. ch2 `enter` returns `startTrashReminder()`. Each action item has a one-line `hint` for Present mode (builder writes; label-free).

- [ ] **Step 1: Write failing tests** — present mode ch1 has 3 action items and test mode has 3 quiz items; ch3 in present has 2 items; emitting `screen.opened {chore, bathroom}` in present crosses `c1-late`; bins item invisible until `notification.shown trash`; logging trash before any banner reveals and crosses bins (Review Focus 1); quiz `reminder-meaning` cannot be crossed before bins (`cross` is ignored while blocked); finishing all ch1 items advances to ch2 after `FLIP_DELAY_MS + FLIP_MS` with clock `18:40`; after ch4 phase is `ending` and `story.ended` emitted; `restart()` resets health to 68 and phase `cover`.
- [ ] **Step 2: Run** `npx vitest run tests/story` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — Expected: pass.
- [ ] **Step 5: Commit** — `feat(hivehold): story chapters and engine`

---

### Task 10: The shell — desk, notepad, scribble, page flip, cover, ending, sound

**Files:**
- Create: `src/shell/{Shell,Desk,Notepad,NoteLine,Scribble,PageFlip,CoverPage,EndingPage,DoodleBee}.tsx`, `src/shell/sound.ts`
- Test: `tests/shell/shell.test.tsx`

**Interfaces:**
- Consumes: `useStory`, `useApp`, `HiveholdApp`, `PhoneFrame`.
- Produces:
```tsx
export type ItemRenderer = (item: Item, state: { crossed?: 'done' | 'skipped'; blocked: boolean }) => ReactNode;
export function Shell(props: {
  renderItem?: ItemRenderer;       // default: <NoteLine/> for every item
  belowPad?: ReactNode;            // Present controls / nothing
  overlay?: ReactNode;             // facilitator strip etc.
  ending?: ReactNode;              // replaces the default EndingPage content (Test: auto-advance)
}): JSX.Element;
export function NoteLine(props: { text: string; crossed?: 'done' | 'skipped'; marker?: ReactNode }): JSX.Element;
export const sound: { enabled: boolean; setEnabled(v: boolean): void; scribble(): void; page(): void; bzzz(): void };
```
- **Desk**: `desk` colour, inline SVG `feTurbulence` paper-fibre noise, faint embossed honeycomb pattern.
- **Notepad**: off-white, blue-grey rules, red margin line, torn top edge (SVG mask), soft shadow, −2° tilt, decorative yellow pencil along the bottom that lifts while a scribble draws. Shows the chapter title, the situation line, then visible items. Revealed items write in (clip-path left→right, ~600 ms).
- **Scribble**: 3 pre-drawn zigzag SVG paths, one picked at random per line, `graphite`, animated `pathLength 0→1` over ~450 ms; `sound.scribble()`. Skipped items get a lighter dashed strike.
- **PageFlip**: `rotateX` curl from the top binding over `FLIP_MS`, next page underneath; reduced motion → crossfade; `sound.page()`.
- **CoverPage**: "Hivehold", DoodleBee, "You're Maya. Four bees, one hive.", button "open the notebook" → `useStory.begin()`.
- **EndingPage**: DoodleBee zips across the pad with a dotted trail, "bzzz!" (`sound.bzzz()`), big handwritten "the hive is happy :)", `hexConfetti()`, Queen `proud` in the app.
- **sound.ts**: Web Audio synthesis (scribble = short band-passed noise bursts; page = noise sweep; bzzz = sawtooth ~180 Hz with 30 Hz vibrato, 700 ms). Default disabled; never throws if `AudioContext` is unavailable.
- **Layout** (§10): ≥1100 px notepad left (~360 px), phone centred, empty right side; 800–1099 px narrower pad overlapping desk edge; <800 px phone only with a slim notepad drawer at the top.

- [ ] **Step 1: Write failing tests** — Shell with story in present mode on cover shows "open the notebook"; clicking it shows "Wednesday, 8:15 am" and three lines; emitting the ch1 present-alt events crosses lines (`data-crossed="done"`); a custom `renderItem` is used when passed; `sound.bzzz()` does not throw in jsdom.
- [ ] **Step 2: Run** `npx vitest run tests/shell` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — Expected: pass.
- [ ] **Step 5: Commit** — `feat(hivehold): desk and notepad shell with scribble and page flip`

---

### Task 11: Present mode entry

**Files:**
- Create: `src/present/{PresentApp,PresentControls,StuckHint,useIdleReset,useNudge}.tsx|ts`
- Modify: `src/entries/present.tsx`
- Test: `tests/present/present.test.tsx`

**Interfaces:**
- Consumes: `Shell`, `useStory`, `sound`, bus.
- Produces: `PresentApp()` = `useStory.init('present')` once + `<MotionConfig reducedMotion="user"><Shell belowPad={<PresentControls/>} /></MotionConfig>`.
  - `PresentControls`: handwritten links "start over" (`useStory.restart()`) and "sound: off/on".
  - `StuckHint`: "stuck?" pencil link under the page; shows the first open item's `hint` in Gochi Hand.
  - `useIdleReset(ms = 90000)`: while phase is `ending`, no pointer/key activity for 90 s → `restart()`.
  - `useNudge()`: on `locked.tapped`, or 3 `ui.deadTap` in a row, the first open notepad line gets a faint pencil underline wiggle (~1.2 s). (Present has no route data; this is the plan's reading of "off-path" for Present mode.)

- [ ] **Step 1: Write failing tests** — "stuck?" reveals the current item's hint; idle reset fires after 90 000 ms only in `ending` (fake timers); `locked.tapped` adds `data-nudge` to the first open line.
- [ ] **Step 2: Run** `npx vitest run tests/present` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test && npm run lint` — Expected: pass, lint clean.
- [ ] **Step 5: Manual check.** `npm run dev`, open `/`, play the whole story on the optimal path; confirm page flips, scribbles, the reminder banner, the swap celebration and the ending. Check 1440 × 900 and 1920 × 1080 and with macOS "Reduce motion" on.
- [ ] **Step 6: Commit** — `feat(hivehold): present mode`

---

### Task 11a: Chapter locks and back-to-Home (spec §6.4)

Added after Tasks 1–11 were built, from an audit of out-of-order play. It changes code from Tasks 4, 7 and 9.

**Files:**
- Create: `src/app/locks.ts`
- Modify: `src/app/store.ts`, `src/app/track.tsx`, `src/story/types.ts`, `src/story/chapters.ts`, `src/story/engine.ts`
- Test: `tests/app/locks.test.tsx`, `tests/story/locks.test.ts`

**Interfaces:**
```ts
// src/app/locks.ts
export function matchesLock(pattern: string, id: string): boolean; // split both on '.', same segment count, '*' matches any one segment
export function isLockedTarget(locks: string[], id: string): boolean;
// src/app/store.ts (additions)
locks: string[];                 // [] at seed; reset() clears it
setLocks(patterns: string[]): void; // no event
goHome(): void;                  // tab 'home', stack [home], sheet closed; emits nothing
// src/story/types.ts
Chapter.locks?: string[];
```
Rules:
- `Tappable` treats an id as locked when its `locked` prop is set **or** `isLockedTarget(useApp.locks, id)`. Locked taps behave exactly as today (`ui.tap`, then `tapLocked` → `locked.tapped`, wiggle, bubble, `onTap` not called). `aria-disabled` follows the combined value.
- `chapters.ts` locks, copied from spec §6.4: ch1 `['*.add', '*.chore.*.check', 'chore.*.log', 'chore.*.swap']`; ch2 `['*.chore.vacuum.check', 'chore.vacuum.log', 'chore.*.swap']`; ch3 `['*.chore.vacuum.check', 'chore.vacuum.log']`; ch4 none.
- Engine `startChapter`: `setLocks(ch.locks ?? [])` and `goHome()` first, then the existing steps (clock, `enter`, `satisfied` check, `story.chapterStarted`). Phase `ending`: `setLocks([])`. Cover (after `init` and `restart`): `setLocks(chapters[0]?.locks ?? [])`. Banners are left alone.
- The app still knows nothing about chapters: `app/` sees only a list of patterns.

- [ ] **Step 1: Write failing tests** — `matchesLock('*.chore.*.check','home.chore.trash.check')` true, `('*.add','add.save')` false, `('chore.*.log','chore.trash.log.x')` false. Rendered `HiveholdApp` with the story in present mode: on the cover and in ch1, clicking `home.chore.trash.check` emits `locked.tapped` and trash stays undone, `home.add` opens no sheet; `jumpTo(1)`: `home.chore.vacuum.check` locked and vacuum undone, `home.chore.trash.check` logs the trash, `chore.trash.swap` and `chore.vacuum.swap` locked; `jumpTo(2)`: `chore.vacuum.swap` opens the swap sheet, `chore.vacuum.log` locked; `jumpTo(3)`: nothing locked. Back-to-Home: on the Hive tab with a chore detail pushed and the add sheet open, `jumpTo(3)` leaves tab `home`, one-screen stack, no sheet, and emits no `tab.selected` / `screen.opened` before `story.chapterStarted`; then clicking `tab.hive` crosses `c4-catchup` (whatever its id is). Ending: `locks` is `[]`.
- [ ] **Step 2: Run** `npx vitest run tests/app/locks.test.tsx tests/story/locks.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test && npm run lint` — Expected: all pass (existing tests that log or swap in a chapter where it's now locked must be updated to do it in the right chapter, not weakened), lint clean.
- [ ] **Step 5: Commit** — `feat(hivehold): chapter locks for out-of-order actions`

---

### Task 12: Study task definitions (routes)

**Files:**
- Create: `src/test/tasks.ts`
- Test: `tests/test/tasks.test.ts`

**Interfaces:**
- Produces:
```ts
export type TaskId = 'T1' | 'A1' | 'T2' | 'T3' | 'T4';
export type TaskDef = { id: TaskId; rq: string[]; requirement: 'A' | 'B' | 'C'; chapterId: string;
  optimalTaps: number; targets: string[]; screens: ScreenId[]; startOn?: (e: BusEvent) => boolean };
export const TASKS: Record<TaskId, TaskDef>;
export const TASK_ORDER: TaskId[]; // ['T1','A1','T2','T3','T4']
export function matchesTarget(pattern: string, target: string): boolean; // trailing '*' = prefix
export function isOnPath(def: TaskDef, e: BusEvent): boolean;
```
Values:
| Task | rq | req | optimal | targets | screens | startOn |
|---|---|---|---|---|---|---|
| T1 | RQ1 | A | 0 | `home.*`, `tab.home`, `chore.back`, `hive.meter` | home, chore | chapter start |
| A1 | — (record `[]`) | B | 4 | `home.add`, `hive.add`, `add.*` | home, hive | chapter start |
| T2 | RQ2 | B | 1 | `banner.trash.*`, `home.chore.trash.*`, `hive.chore.trash.*`, `chore.trash.*`, `chore.back` | home, chore | `notification.shown` id `trash` |
| T3 | RQ3 | C | 4 | `home.chore.vacuum.open`, `hive.chore.vacuum.open`, `chore.vacuum.swap`, `swap.person.jordan`, `swap.offer.*`, `swap.send`, `banner.swap-accepted-*`, `chore.back` | home, hive, chore | chapter start |
| T4 | RQ1, RQ2 | A | 1 | `tab.hive`, `hive.*`, `tab.home`, `home.*`, `chore.back` | hive, home, chore | chapter start |

`isOnPath`: `ui.tap` → target matches; `ui.deadTap` → false; `locked.tapped` → false; `screen.opened`/`tab.selected` → screen in `screens`; other events → not tap-like (excluded from counts).

- [ ] **Step 1: Write failing tests** — `matchesTarget('add.*','add.day.Thu')` true, `('tab.hive','tab.home')` false; T3: `swap.person.sam` off-path, `swap.person.jordan` on; T2: `banner.trash.log` on, `tab.calendar` off; `ui.deadTap` always off.
- [ ] **Step 2: Run** `npx vitest run tests/test/tasks.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — Expected: pass.
- [ ] **Step 5: Commit** — `feat(hivehold): study task route definitions`

---

### Task 13: Tracker — attribution and per-task summaries

**Files:**
- Create: `src/test/tracker.ts`
- Test: `tests/test/tracker.test.ts`

**Interfaces:**
- Consumes: `TASKS`, chapters (for item → task mapping via `story.itemCrossed.taskId`).
- Produces:
```ts
export type LoggedEvent = BusEvent & { t: number; chapter: string | null; task: TaskId | null; screen: ScreenId; onPath?: boolean };
export type TaskSummary = { id: TaskId; rq: string[]; requirement: 'A'|'B'|'C'; startedAtMs: number | null; endedAtMs: number | null;
  timeMs: number | null; optimalTaps: number; observedTaps: number; onPathTaps: number; offPathTaps: number;
  deadTaps: number; lockedTaps: number; offPathScreens: ScreenId[]; outcome: 'completed' | 'assisted' | 'skipped' | 'incomplete';
  extras?: { timeToFirstReactMs: number | null; logSource: LogSource | null; bannerShownCount: number; snoozed: boolean } };
export function createTracker(): {
  handle(e: BusEvent, t: number, screen: ScreenId): LoggedEvent;
  currentTask(): TaskId | null;              // most recently started active task
  markAssisted(t: number): void;              // current task
  markSkipped(): TaskId | null;               // marks current task skipped; caller crosses its items via useStory.cross(id,'skipped')
  summaries(): TaskSummary[];                 // TASK_ORDER order
  snapshot(): unknown; restore(s: unknown): void;
};
```
Rules (§8.1 + the overlap rule):
- A task becomes active on `story.chapterStarted` for its chapter, unless it has `startOn`, in which case on the first matching event. T2 never starts if trash was logged before the banner; then on chapter end T2 is `completed` with `startedAtMs` = time of the `chore.logged`, `timeMs` 0, `bannerShownCount` 0, `timeToFirstReactMs` null, `logSource` from the event.
- A task ends when all items with its `taskId` are crossed (`story.itemCrossed`). Outcome: `skipped` if any of its items crossed `skipped`; else `assisted` if `markAssisted` was called; else `completed`. Tasks never ended are `incomplete`.
- Attribution of a tap-like event: if it is on-path for exactly one active task → that task; for several → most recently started of those; for none → most recently started active task, `onPath: false`. Before any task starts → `task: null`.
- `observedTaps` counts `ui.tap`, `ui.deadTap` (`locked.tapped` arrives together with a `ui.tap` and is only counted in `lockedTaps`). `offPathScreens` appends `screen.opened` screens that are off-path, in order.
- T2 extras: `timeToFirstReactMs` = first `ui.tap` matching `banner.trash.*` or `*.chore.trash.*` after the first `notification.shown trash`, minus that show time; `bannerShownCount` = count of `notification.shown trash`; `snoozed` = any `notification.action snooze`; `logSource` from `chore.logged trash`.

- [ ] **Step 1: Write failing tests** — (a) ch2 scenario: chapterStarted ch2 at 0 → `ui.tap home.add` at 1000 (A1, on) → `notification.shown trash` at 6000 (T2 starts) → `ui.tap banner.trash.log` at 9000 (T2, on) → `ui.tap add.day.Thu` at 10000 (A1, on) → `ui.tap tab.calendar` at 11000 (T2 = most recent, off), followed by `screen.opened calendar` → after both tasks' items cross: T2 `timeToFirstReactMs` 3000, `offPathTaps` 1, `offPathScreens` `['calendar']`; A1 `onPathTaps` 2. (b) Review Focus 1: trash logged via `home.chore.trash.check` before any banner → T2 `bannerShownCount` 0, `timeToFirstReactMs` null, `logSource` 'home'. (c) Review Focus 2: T3 with `swap.person.sam` then `swap.person.jordan` → offPath 1, onPath includes jordan. (d) Review Focus 5: during overlap, `markSkipped()` returns `'T2'` and only T2 outcome is `skipped`. (e) `markAssisted` → outcome `assisted`.
- [ ] **Step 2: Run** `npx vitest run tests/test/tracker.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement** as a pure module (no React, no store).
- [ ] **Step 4: Run** — Expected: pass.
- [ ] **Step 5: Commit** — `feat(hivehold): study tracker with task attribution`

---

### Task 14: Quizzes and the sticky note

**Files:**
- Create: `src/test/quizzes.ts`, `src/test/checkAnswer.ts`, `src/test/ui/StickyQuiz.tsx`, `src/test/ui/TestItem.tsx`
- Test: `tests/test/checkAnswer.test.ts`, `tests/test/sticky.test.tsx`

**Interfaces:**
- Produces:
```ts
export type Quiz = { id: string; taskId: TaskId; question: string } &
  ({ kind: 'mc'; options: string[]; correct: string | (() => string) } | { kind: 'short'; keywords: string[]; correctLabel: string });
// a function `correct` is resolved each time an answer is checked
export const QUIZZES: Record<string, Quiz>;
export function checkAnswer(q: Quiz, answer: string): boolean | null; // null = empty → not an attempt
export function levenshtein(a: string, b: string): number;
export const RETRY_LINES = ['not quite — have another look', 'hmm, try again', 'not that one — look again'];
```
Quiz content (§6.2; question = the notepad line):
- `late-whose` mc: "Sam · bathroom" ✓, "Maya · trash", "Jordan · counters", "nothing is late"
- `today-mine` mc: "take out trash" ✓, "vacuum", "clean bathroom", "nothing"
- `hive-overall` mc: "thriving", "doing okay" ✓, "struggling", "can't tell"
- `reminder-meaning` short: keywords `trash, bins, bin, garbage, recycling, rubbish`; correctLabel "take out the trash"
- `vacuum-who` mc: "Maya", "Jordan" ✓, "Sam", "nobody yet"
- `still-late` mc: "Sam · bathroom" ✓, "Jordan · vacuum", "Maya · trash", "nothing late"
- `longest-streak` mc: "Maya" ✓, "Jordan", "Sam", "Priya"
- `hive-trend` mc: "better" ✓, "same", "worse" — `correct` is a function of `useApp.getState().health` against `HEALTH_START` (68): above "better", equal "same", below "worse" (spec §6.2 ch4)

`checkAnswer` short: trim + lowercase; true if any word of the answer equals a keyword, or is within Levenshtein 1 of a keyword of length ≥ 5. Empty after trim → `null`.

- `TestItem: ItemRenderer` — action items render `NoteLine`; quiz items render `NoteLine` with a small pencil "?" marker and, when it's the first open unblocked quiz on the page, a `StickyQuiz`.
- `StickyQuiz({ quiz, onAttempt(answer, correct), onCorrect })` — yellow sticky slaps on (slight rotation, shadow); MC via Radix `RadioGroup` styled as handwriting, short via one-line input; button "that's it". Correct → peel-off animation, then `onCorrect` (caller does `useStory.cross(itemId)`). Wrong → gentle shake, red-pencil margin note with the next `RETRY_LINES` line (Gochi Hand), picked MC option lightly struck through and disabled. No hints. The phone stays usable while a sticky is open.

- [ ] **Step 1: Write failing tests** — `checkAnswer(reminder,'  BINS ')` true; `'garbge'` true; `'the dog'` false; `''` null; `levenshtein('kitten','sitting')` 3; mc exact match only; `hive-trend` accepts "better" at health 74 and "same" (not "better") at 68. Sticky: wrong option → `onAttempt('Maya · trash', false)`, margin note shows a `RETRY_LINES` entry, option disabled, text contains no "wrong"; then correct → `onCorrect` called once.
- [ ] **Step 2: Run** `npx vitest run tests/test/checkAnswer.test.ts tests/test/sticky.test.tsx` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — Expected: pass.
- [ ] **Step 5: Commit** — `feat(hivehold): quiz content, validation and sticky note`

---

### Task 15: Export (JSON + CSV)

**Files:**
- Create: `src/test/export.ts`
- Test: `tests/test/export.test.ts`

**Interfaces:**
- Consumes: `TaskSummary`, `LoggedEvent`, `QUIZZES`.
- Produces:
```ts
export type SessionMeta = { participantId: string; facilitator: string; noteTaker: string; device: string; soundOn: boolean };
export type QuizAttempt = { quizId: string; answer: string; correct: boolean; atMs: number };
export type Note = { atMs: number; taskId: TaskId | null; text: string };
export type Rating = 1 | 2 | 3 | 4 | 5 | null;
export type Survey = { findEase: Rating; logEase: Rating; swapEase: Rating; oneWord: string };
export type ExportFile = { schemaVersion: 1; build: { appVersion: string; mode: 'test' }; session: SessionMeta & { startedAt: string; endedAt: string; durationMs: number };
  tasks: (Omit<TaskSummary,'startedAtMs'|'endedAtMs'> & { startedAt: string | null; quizzes: { id: string; firstTryCorrect: boolean; attempts: number }[]; notes: Note[] })[];
  quizzes: { id: string; taskId: TaskId; question: string; correctAnswer: string; attempts: QuizAttempt[] }[];
  survey: Survey; facilitatorNotes: string; events: LoggedEvent[] };
export function buildExport(input: { meta: SessionMeta; startedAtEpoch: number; endedAtEpoch: number; summaries: TaskSummary[];
  attempts: QuizAttempt[]; notes: Note[]; survey: Survey; facilitatorNotes: string; events: LoggedEvent[] }): ExportFile;
export const CSV_COLUMNS: string[];
export function toCsv(f: ExportFile): string;
export function fileName(participantId: string, at: Date, ext: 'json' | 'csv'): string; // hivehold_P03_2026-11-25_1430.json
export function downloadText(name: string, text: string, mime: string): void; // Blob + <a download>
```
`CSV_COLUMNS` exactly (§8.3): `participantId, taskId, rq, requirement, timeMs, lostIncidents, optimalTaps, observedTaps, onPathTaps, offPathTaps, deadTaps, lockedTaps, offPathScreens, quizFirstTryCorrect, quizWrongAttempts, outcome, notes, findEase, logEase, swapEase`. `rq` and list fields joined with `;`; `lostIncidents` always empty; `quizFirstTryCorrect` as `n/m`; RFC 4180 quoting (quote fields with comma, quote or newline; double inner quotes). Quizzes with no attempts (Skipped) have `firstTryCorrect: false, attempts: 0`.

- [ ] **Step 1: Write failing tests** — header equals `CSV_COLUMNS.join(',')`; 5 data rows in `TASK_ORDER`; a note containing `,` and `"` round-trips quoted; `fileName('P03', new Date(2026,10,25,14,30), 'json')` = `hivehold_P03_2026-11-25_1430.json`; `buildExport` puts quiz attempts under both `quizzes[]` and the task's `quizzes` summary with correct `firstTryCorrect`; `build.appVersion` equals `__APP_VERSION__`.
- [ ] **Step 2: Run** `npx vitest run tests/test/export.test.ts` — Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** — Expected: pass.
- [ ] **Step 5: Commit** — `feat(hivehold): JSON and CSV export`

---

### Task 16: Test mode app — session, setup, strip, survey, thanks, wrap-up, resume

**Files:**
- Create: `src/test/session.ts`, `src/test/persist.ts`, `src/test/ui/{Setup,FacilitatorStrip,Survey,Thanks,WrapUp}.tsx`, `src/test/TestApp.tsx`
- Modify: `src/entries/test.tsx`
- Test: `tests/test/session.test.ts`, `tests/test/persist.test.ts`, `tests/test/testapp.test.tsx`

**Interfaces:**
- Consumes: tracker, quizzes, export, `Shell`, `useStory`, `useApp`, bus.
- Produces:
  - `useSession` store: `meta`, `phase: 'setup' | 'story' | 'survey' | 'thanks' | 'wrapup'`, `startedAtEpoch`, `t0` (`performance.now()` at "open the notebook"), `tracker`, `events: LoggedEvent[]`, `attempts`, `notes`, `survey`, `facilitatorNotes`; actions `start(meta)`, `record(e)`, `attempt(quizId, answer, correct)`, `addNote(text)`, `assist()`, `skip()` (calls `tracker.markSkipped()` then `useStory.cross(id,'skipped')` for that task's open items), `setSurvey`, `finishStory()`, `finishSurvey()`, `openWrapUp()`, `resetAll()`. It subscribes to the bus once and records every event with `t = performance.now() - t0`.
  - `persist.ts`: `saveSnapshot()` (on every recorded event, to `sessionStorage['hivehold.session']`: session + `useApp.getState()` data fields + `useStory` state + `tracker.snapshot()`), `loadSnapshot()`, `clearSnapshot()`, `resume(snapshot)` (restore all three, `useStory.jumpTo(index)` which re-runs the chapter's `enter`; T0 offset so `t` continues), `exportedIds(): string[]` / `markExported(id)` in `localStorage['hivehold.exportedIds']`.
  - **Setup** (Inter, plain): participant ID (`/^P\d{2}$/`, inline error otherwise; warning "P03 was already exported on this browser" if in `exportedIds`), facilitator, note-taker, device (prefilled "Study laptop"), sound toggle, **Start session**. If a snapshot exists: "Resume P03?" with Resume / Discard. Then the cover page; `t0` is set by "open the notebook".
  - **FacilitatorStrip**: toggled by Ctrl+Shift+H, closed by Esc; dark pill bottom-right with Assisted, Skip task, Note (input + save), Restart session (Radix confirm dialog → `resetAll` + `useStory.restart()` + clear snapshot), current task id and elapsed mm:ss. Uses `lucide-react` icons.
  - **Survey**: new notepad page, the three questions with interview wording (§7.4) and five hex buttons labelled 1–5 with "very easy" / "very hard" end labels, plus optional "one word for Hivehold"; **done** enabled when the three ratings are set.
  - **Thanks**: "thank you, P03 — you were a great bee.", DoodleBee, confetti; small "continue (facilitator)" text button → wrap-up.
  - **WrapUp** (Inter): facilitator notes textarea, the in-session notes list, summary table (task, time, optimal / on-path / off-path taps, quiz first-try n/m, outcome), **Download JSON**, **Download CSV** (each calls `markExported`), then **Start next participant** (`resetAll`, clear snapshot, back to setup).
  - `TestApp`: `useStory.init('test')`; renders Setup | `<Shell renderItem={TestItem} overlay={<FacilitatorStrip/>} ending={…}/>` (ending shows the shell celebration then after 2.5 s `finishStory()`) | Survey | Thanks | WrapUp. Imports `TEST_LAYER_MARKER` and sets `document.body.dataset.layer = TEST_LAYER_MARKER` so the bundle check can find it.
- Test runs: `entries/test.tsx` renders `<MotionConfig reducedMotion="user"><TestApp/></MotionConfig>`.

- [ ] **Step 1: Write failing tests** — session: recorded events carry `participantId`-independent `t` relative to `t0`, chapter and task stamps; `skip()` during ch2 overlap crosses only T2's open items; persist (Review Focus 3): save after ch2 start, `resume(loadSnapshot())` restores health, story index 1, event count, and a pending reminder re-arms (fake timers: banner appears within 20 000 ms); setup rejects `p3` and warns for an exported ID; TestApp end-to-end in jsdom is covered by Playwright (Task 17), so here only: Ctrl+Shift+H toggles the strip.
- [ ] **Step 2: Run** `npx vitest run tests/test` — Expected: FAIL for new tests.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test && npm run lint` — Expected: all pass, lint clean.
- [ ] **Step 5: Manual check** — `npm run dev`, open `/test.html`, run P99 through, refresh mid-chapter 2 and resume, download both files and open the CSV in a spreadsheet.
- [ ] **Step 6: Commit** — `feat(hivehold): test mode session, facilitator tools and wrap-up`

---

### Task 17: End-to-end runs and the bundle check

**Files:**
- Create: `playwright.config.ts`, `e2e/present.spec.ts`, `e2e/test-mode.spec.ts`, `scripts/check-bundle.mjs`
- Modify: `package.json` (scripts `e2e`, `check:bundle`), project `README.md` (create: how to run dev, build, test, Present vs Test URLs, facilitator shortcut, how to reset)

**Interfaces:**
- Consumes: everything.

- [ ] **Step 1: Write `scripts/check-bundle.mjs`** — reads `dist/.vite/manifest.json`, walks `index.html`'s entry `file` + transitive `imports` (and `dynamicImports`), reads each JS file, exits 1 if any contains `__HIVEHOLD_TEST_LAYER__` or `"longest-streak"`; also asserts the `test.html` closure does contain the marker (so the check can't pass vacuously).
- [ ] **Step 2: Write `e2e/present.spec.ts`** — `webServer: npm run build && npm run preview` on port 4173; open `/`, play the optimal path (cover → `home.chore.bathroom.open` back, `home.chore.trash.open` back, `home.meter`; ch2 `home.add` → water plants → Thu → save, wait for banner, `banner.trash.log`; ch3 vacuum → swap → jordan → send, wait for accepted; ch4 `tab.hive`, open bathroom) using `[data-tap="…"]` selectors; expect "the hive is happy" visible.
- [ ] **Step 3: Write `e2e/test-mode.spec.ts`** — open `/test.html`, setup P99, play the optimal path answering every quiz correctly on first try, fill survey (2,1,3,"cute"), continue, type facilitator note, `page.waitForEvent('download')` for JSON; parse it and assert: `session.participantId === 'P99'`, 5 tasks in order T1,A1,T2,T3,T4, every task `outcome: 'completed'` and `offPathTaps: 0`, every quiz `firstTryCorrect`, T2 `extras.logSource === 'banner'`, `survey.findEase === 2`, `facilitatorNotes` contains the note. Download CSV and assert header line equals `CSV_COLUMNS`.
- [ ] **Step 4: Run** `npm run build && npm run check:bundle && npx playwright install chromium && npm run e2e` — Expected: bundle check prints OK, both specs pass. (The ch2 banner wait is up to 20 s; set the test timeout to 120 s.)
- [ ] **Step 5: Commit** — `test(hivehold): e2e runs and present-bundle isolation check`

---

## Self-review notes

- Spec coverage: §3 → Tasks 1, 2, 9, 11a, 16; §6.4 → Task 11a; §4 → Task 1; §5 → Tasks 6–8, 10; §6 → Tasks 3, 5, 7–9; §7 → Tasks 14, 16; §8 → Tasks 12, 13, 15; §9 → Task 11; §10 → Tasks 6, 10; §11 → Task 10; §12 → Tasks 2–17, 17.
- Plan deviations from the spec, all minor: the bus is a hand-written `Set` instead of `mitt` (one channel, no gain); sounds are synthesized instead of bundled files (offline, no licensing); Present-mode nudges trigger on locked/dead taps because route data lives in `test/`.
