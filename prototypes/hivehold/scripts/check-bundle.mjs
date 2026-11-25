// Present-bundle isolation check: nothing from src/test/ may ship in index.html.
// Walks each entry's JS closure in the Vite manifest and greps it. Run after `npm run build`.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import console from 'node:console'
import process from 'node:process'

const DIST = 'dist'
const manifest = JSON.parse(readFileSync(join(DIST, '.vite/manifest.json'), 'utf8'))

// The marker TestApp sets on <body>, plus quiz copy that only src/test/quizzes.ts
// holds. Quiz ids like "longest-streak" can't be used: story/chapters.ts names
// them as quizId, so they legitimately ship in the shared chunk.
const FORBIDDEN = ['__HIVEHOLD_TEST_LAYER__', 'Jordan · counters', 'have another look']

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

const present = jsText('index.html')
const test = jsText('test.html')
let failed = false

for (const s of FORBIDDEN) {
  if (present.includes(s)) {
    console.error(`FAIL: index.html bundle contains ${JSON.stringify(s)}`)
    failed = true
  }
  // Guard against a vacuous pass (renamed string, minified away, wrong manifest key).
  if (!test.includes(s)) {
    console.error(`FAIL: test.html bundle is missing ${JSON.stringify(s)}, so the check proves nothing`)
    failed = true
  }
}

if (failed) process.exit(1)
console.log('check:bundle OK: the present bundle carries no test-layer code')
