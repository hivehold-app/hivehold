import { afterEach, describe, expect, it } from 'vitest'
import { useApp } from '@/app/store'
import { HEALTH_START } from '@/app/rules'
import { CHAPTERS } from '@/story/chapters'
import { checkAnswer, levenshtein } from '@/test/checkAnswer'
import { QUIZZES } from '@/test/quizzes'

afterEach(() => useApp.getState().reset())

describe('checkAnswer', () => {
  const reminder = QUIZZES['reminder-meaning']

  it('trims and lowercases short answers (RF4)', () => {
    expect(checkAnswer(reminder, '  BINS ')).toBe(true)
    expect(checkAnswer(reminder, 'put the Garbage out')).toBe(true)
  })

  it('accepts a one-letter typo only on keywords of five or more letters', () => {
    expect(checkAnswer(reminder, 'garbge')).toBe(true)
    expect(checkAnswer(reminder, 'bns')).toBe(false)
  })

  it('rejects unrelated answers and ignores empty ones', () => {
    expect(checkAnswer(reminder, 'the dog')).toBe(false)
    expect(checkAnswer(reminder, '')).toBeNull()
    expect(checkAnswer(reminder, '   ')).toBeNull()
  })

  it('takes the late chore by name, typos included', () => {
    const q = QUIZZES['late-what']
    expect(checkAnswer(q, 'the bathroom')).toBe(true)
    expect(checkAnswer(q, 'cleaning the toilet')).toBe(true)
    expect(checkAnswer(q, 'bathrom')).toBe(true)
    expect(checkAnswer(q, 'trash')).toBe(false)
  })

  it('matches multiple-choice options exactly', () => {
    const q = QUIZZES['late-whose']
    expect(checkAnswer(q, 'Sam')).toBe(true)
    expect(checkAnswer(q, 'sam')).toBe(false)
    expect(checkAnswer(q, 'Maya')).toBe(false)
    expect(checkAnswer(q, '')).toBeNull()
  })

  it('keys hive-trend to hive health', () => {
    const q = QUIZZES['hive-trend']
    useApp.setState({ health: 74 })
    expect(checkAnswer(q, 'better')).toBe(true)
    useApp.setState({ health: HEALTH_START })
    expect(checkAnswer(q, 'better')).toBe(false)
    expect(checkAnswer(q, 'same')).toBe(true)
    useApp.setState({ health: 60 })
    expect(checkAnswer(q, 'worse')).toBe(true)
  })
})

describe('levenshtein', () => {
  it('counts edits', () => {
    expect(levenshtein('kitten', 'sitting')).toBe(3)
    expect(levenshtein('', 'abc')).toBe(3)
    expect(levenshtein('bins', 'bins')).toBe(0)
  })
})

describe('QUIZZES', () => {
  it('has a quiz for every quiz item, with its task and notepad line', () => {
    for (const item of CHAPTERS.flatMap((ch) => ch.items)) {
      if (item.kind !== 'quiz') continue
      expect(QUIZZES[item.quizId]).toMatchObject({ id: item.quizId, taskId: item.taskId, question: item.text })
    }
  })
})
