import { createElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render } from '@testing-library/react'
import { subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'
import { useApp } from '@/app/store'
import { HiveholdApp } from '@/app/HiveholdApp'
import { REMINDER } from '@/app/reminders'
import { CHAPTERS } from '@/story/chapters'
import { FLIP_DELAY_MS, FLIP_MS, useStory } from '@/story/engine'

// canvas-confetti needs a real canvas.
vi.mock('@/app/celebrate', () => ({ hexConfetti: vi.fn() }))

let events: BusEvent[] = []
let unsubscribe: () => void

const story = () => useStory.getState()
const chore = (id: string) => useApp.getState().chores.find((c) => c.id === id)!
// The newest match, in case a screen is still leaving under AnimatePresence.
const el = (id: string) => {
  const all = document.querySelectorAll(`[data-tap="${id}"]`)
  return all[all.length - 1]
}
const tap = (id: string) => fireEvent.click(el(id))
const lockedTaps = () => events.filter((e) => e.type === 'locked.tapped').map((e) => e.type === 'locked.tapped' && e.target)
const openChore = (id: string) => act(() => useApp.getState().push({ id: 'chore', choreId: id }))
const jumpTo = (index: number) => act(() => story().jumpTo(index))

beforeEach(() => {
  useApp.getState().reset()
  story().init('present')
  render(createElement(HiveholdApp))
  events = []
  unsubscribe = subscribe((e) => events.push(e))
})

afterEach(() => {
  unsubscribe()
  story().restart()
  useApp.getState().reset()
  vi.useRealTimers()
})

describe('chapter locks', () => {
  it('locks check-off and add on the cover and in chapter 1', () => {
    for (const start of [false, true]) {
      if (start) act(() => story().begin())
      events = []
      tap('home.chore.trash.check')
      tap('home.add')
      expect(lockedTaps()).toEqual(['home.chore.trash.check', 'home.add'])
      expect(chore('trash').doneAt).toBeUndefined()
      expect(useApp.getState().sheet).toBeNull()
    }
  })

  it('chapter 2: vacuum check and all swaps locked, trash check-off open', () => {
    jumpTo(1)
    tap('home.chore.vacuum.check')
    expect(lockedTaps()).toEqual(['home.chore.vacuum.check'])
    expect(chore('vacuum').doneAt).toBeUndefined()
    // Swaps first: a logged chore no longer offers one.
    openChore('trash')
    tap('chore.trash.swap')
    openChore('vacuum')
    tap('chore.vacuum.swap')
    expect(lockedTaps()).toEqual(['home.chore.vacuum.check', 'chore.trash.swap', 'chore.vacuum.swap'])
    expect(useApp.getState().sheet).toBeNull()
    act(() => useApp.getState().goHome())
    tap('home.chore.trash.check')
    expect(chore('trash').doneAt).toBeDefined()
  })

  it('restart() puts the cover back under chapter 1\'s locks', () => {
    jumpTo(3)
    expect(useApp.getState().locks).toEqual([])
    act(() => story().restart())
    expect(story().phase).toBe('cover')
    expect(useApp.getState().locks).toEqual(CHAPTERS[0].locks)
    tap('home.add')
    expect(lockedTaps()).toEqual(['home.add'])
  })

  it('chapter 2: vacuum log is locked from the chore detail', () => {
    jumpTo(1)
    openChore('vacuum')
    tap('chore.vacuum.log')
    expect(lockedTaps()).toEqual(['chore.vacuum.log'])
    expect(chore('vacuum').doneAt).toBeUndefined()
  })

  it('chapter 2: the reminder banner still logs the trash', () => {
    vi.useFakeTimers()
    jumpTo(1)
    act(() => vi.advanceTimersByTime(REMINDER.fallbackMs))
    tap('banner.trash.log')
    expect(lockedTaps()).toEqual([])
    expect(chore('trash').doneAt).toBeDefined()
    expect(story().crossed['c2-bins']).toBe('done')
  })

  it('chapter 3: vacuum check is locked on the Hive tab too', () => {
    jumpTo(2)
    act(() => useApp.getState().selectTab('hive'))
    tap('hive.chore.vacuum.check')
    expect(lockedTaps()).toEqual(['hive.chore.vacuum.check'])
    expect(chore('vacuum').doneAt).toBeUndefined()
  })

  it('chapter 3: vacuum swap opens, vacuum log locked', () => {
    jumpTo(2)
    openChore('vacuum')
    tap('chore.vacuum.log')
    expect(lockedTaps()).toEqual(['chore.vacuum.log'])
    expect(chore('vacuum').doneAt).toBeUndefined()
    tap('chore.vacuum.swap')
    expect(useApp.getState().sheet).toEqual({ id: 'swap', choreId: 'vacuum' })
  })

  it('chapter 4: nothing locked', () => {
    jumpTo(3)
    expect(useApp.getState().locks).toEqual([])
    tap('home.add')
    expect(useApp.getState().sheet).toEqual({ id: 'add' })
    expect(lockedTaps()).toEqual([])
  })

  it('the ending page has no locks', () => {
    vi.useFakeTimers()
    jumpTo(3)
    for (const item of story().items) act(() => story().cross(item.id))
    act(() => vi.advanceTimersByTime(FLIP_DELAY_MS + FLIP_MS))
    expect(story().phase).toBe('ending')
    expect(useApp.getState().locks).toEqual([])
  })
})

describe('back to Home on chapter start', () => {
  it('quietly closes everything, so chapter 4 can still be crossed from the Hive tab', () => {
    act(() => {
      const app = useApp.getState()
      app.selectTab('hive')
      app.push({ id: 'chore', choreId: 'vacuum' })
      app.openSheet('add')
    })
    events = []
    jumpTo(3)
    const s = useApp.getState()
    expect(s.tab).toBe('home')
    expect(s.stack).toEqual([{ id: 'home' }])
    expect(s.sheet).toBeNull()
    const started = events.findIndex((e) => e.type === 'story.chapterStarted')
    expect(started).toBeGreaterThanOrEqual(0)
    expect(events.slice(0, started).filter((e) => ['tab.selected', 'screen.opened', 'sheet.closed'].includes(e.type))).toEqual([])
    expect(story().crossed['c4-catchup']).toBeUndefined()
    tap('tab.hive')
    expect(story().crossed['c4-catchup']).toBe('done')
  })
})
