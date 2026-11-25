// Bundle isolation check: nothing from src/test/ may ship in index.html (home), present.html or results.html.
// Walks each entry's JS closure in the Vite manifest and greps it. Run after `npm run build`.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import console from 'node:console'
import process from 'node:process'

const DIST = 'dist'
const manifest = JSON.parse(readFileSync(join(DIST, '.vite/manifest.json'), 'utf8'))

// One literal per src/test module, each found nowhere else in src/ and kept
// verbatim by the minifier (strings, object keys and regex sources are). Quiz ids
// like "longest-streak" can't be used: story/chapters.ts names them as quizId,
// so they legitimately ship in the shared chunk.
const FORBIDDEN = [
  '__HIVEHOLD_TEST_LAYER__', // marker.ts
  'Jordan · counters', // quizzes.ts
  'have another look', // quizzes.ts
  'wrapup', // session.ts (and TestApp.tsx, which has no literal of its own)
  '[^a-z]+', // checkAnswer.ts
  'home.chore.vacuum.open', // tasks.ts
  '[^.]+\\.chore\\.trash\\.', // tracker.ts
  'lostIncidents', // export.ts
  'hivehold.session', // persist.ts
  'resumed after refresh', // persist.ts
  'Facilitator only', // ui/Setup.tsx
  'Session note', // ui/FacilitatorStrip.tsx
  'retry-note', // ui/StickyQuiz.tsx
  'quiz-marker', // ui/TestItem.tsx
  'How easy was it to log the chore as done?', // ui/Survey.tsx
  'you were a great bee', // ui/Thanks.tsx
  'Download JSON', // ui/WrapUp.tsx
]

function closure(key, seen = new Set()) {
  if (seen.has(key)) return seen
  const chunk = manifest[key]
  if (!chunk) throw new Error(`manifest has no entry "${key}"`)
  seen.add(key)
  for (const dep of [...(chunk.imports ?? []), ...(chunk.dynamicImports ?? [])]) closure(dep, seen)
  return seen
}

function jsText(entry) {
  return [...closure(entry)]
    .map((key) => manifest[key].file)
    .filter((file) => file.endsWith('.js'))
    .map((file) => readFileSync(join(DIST, file), 'utf8'))
    .join('\n')
}

// The homepage, Present page and Saved results page must stay free of test-layer code.
const clean = ['index.html', 'present.html', 'results.html'].map((entry) => [entry, jsText(entry)])
const test = jsText('test.html')
let failed = false

for (const s of FORBIDDEN) {
  for (const [entry, text] of clean) {
    if (text.includes(s)) {
      console.error(`FAIL: ${entry} bundle contains ${JSON.stringify(s)}`)
      failed = true
    }
  }
  // Guard against a vacuous pass (renamed string, minified away, wrong manifest key).
  if (!test.includes(s)) {
    console.error(`FAIL: test.html bundle is missing ${JSON.stringify(s)}, so the check proves nothing`)
    failed = true
  }
}

if (failed) process.exit(1)
console.log('check:bundle OK: the home, present and results bundles carry no test-layer code')
