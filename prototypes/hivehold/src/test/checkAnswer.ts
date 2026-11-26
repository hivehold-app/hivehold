import type { Quiz } from './quizzes'

const TYPO_MIN_LENGTH = 5 // keywords this long tolerate one wrong, missing or extra letter

// Edit distance (insertions, deletions, substitutions), one row at a time.
export function levenshtein(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = row
  }
  return prev[b.length]
}

// null means nothing was given, which is not an attempt. Multiple choice needs
// the exact option; a short answer passes when any of its words is a keyword,
// or one letter off a long keyword (spec §7.2).
export function checkAnswer(q: Quiz, answer: string): boolean | null {
  const given = answer.trim()
  if (!given) return null
  if (q.kind === 'mc') return given === (typeof q.correct === 'function' ? q.correct() : q.correct)
  const words = given.toLowerCase().split(/[^a-z]+/).filter(Boolean)
  return words.some((w) =>
    q.keywords.some((k) => w === k || (k.length >= TYPO_MIN_LENGTH && levenshtein(w, k) <= 1)),
  )
}
