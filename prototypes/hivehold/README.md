# Hivehold prototype

A clickable, high-fidelity prototype of Hivehold: an iPhone on a desk with the app running inside it, and a notepad that walks the tester through four short chapters. React + Tailwind, no backend; state lives in memory.

## Run it

```sh
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check and build to dist/
npm run preview      # serve dist/ at http://localhost:4173
```

## Pages

- **Home** (`/`, `index.html`): the facilitator's starting point, with links to Test mode, Present mode and Saved results.
- **Saved results** (`/results.html`): every Test session that reached wrap-up in this browser, with JSON and CSV downloads and a delete button.
- **Present** (`/present.html`): the booth demo. The story without quizzes, a hint link when stuck, and "start over" / sound controls under the notepad.
- **Test** (`/test.html`): the usability study. Facilitator setup (participant ID like `P03`), the story with quiz stickies, a short survey, a thank-you page, then the facilitator wrap-up with JSON and CSV downloads.

## Facilitator

- **Ctrl+Shift+H** toggles the facilitator strip in Test mode (Esc closes it).
- Test sessions autosave in the browser. After a refresh, setup offers to resume or discard the session.
- Every Test session that reaches wrap-up is also saved in this browser's `localStorage`. If a download was missed, get the JSON or CSV again from **Saved results** (linked from the homepage and the wrap-up page). The copies stay until deleted there or the browser's site data is cleared, and they never leave the machine.

## Reset

- Present: "start over" under the notepad, or "play again" on the last page. Reloading also resets.
- Test: "Start next participant" on the wrap-up page (shown after a download), or "Discard" on the resume prompt.

## Checks

```sh
npm test             # unit tests (Vitest)
npm run lint
npm run build && npm run check:bundle   # the Home, Present and Saved results bundles carry no Test-mode code
npx playwright install chromium         # once
npm run e2e          # builds, serves on port 4173, checks the homepage links, Saved results and plays both modes end to end
```
