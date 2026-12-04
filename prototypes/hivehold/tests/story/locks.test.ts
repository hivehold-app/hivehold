import { createElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render } from '@testing-library/react'
import { subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'
import { useApp } from '@/app/store'
import { HiveholdApp } from '@/app/HiveholdApp'
import { triggerTrashReminder } from '@/app/reminders'
import { CHAPTERS } from '@/story/chapters'
import { FLIP_DELAY_MS, FLIP_MS, resolveItems, useStory } from '@/story/engine'
import type { Chapter } from '@/story/types'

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
  // The strict out-of-order locks are Test mode's; Present mode is free roam (below).
  it('locks check-off and add on the cover and in chapter 1', () => {
    act(() => story().init('test'))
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
    act(() => story().init('test'))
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
    act(() => story().init('test'))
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
    jumpTo(1)
    act(() => triggerTrashReminder())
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

describe('present mode free roam', () => {
  it('leaves add, check-off and swap open on the cover and every page, guarding only the vacuum before chapter 3', () => {
    for (const index of [-1, 0, 1, 2]) {
      if (index >= 0) jumpTo(index)
      events = []
      tap('home.add')
      expect(useApp.getState().sheet).toEqual({ id: 'add' })
      act(() => useApp.getState().goHome())
      openChore('trash')
      tap('chore.trash.swap')
      expect(useApp.getState().sheet).toEqual({ id: 'swap', choreId: 'trash' })
      act(() => useApp.getState().goHome())
      tap('home.chore.vacuum.check')
      expect(lockedTaps()).toEqual(['home.chore.vacuum.check'])
      expect(chore('vacuum').doneAt).toBeUndefined()
    }
  })

  it('logs the trash on the first page, and crosses it when chapter 2 opens', () => {
    act(() => story().begin())
    tap('home.chore.trash.check')
    expect(chore('trash').doneAt).toBeDefined()
    jumpTo(1)
    expect(story().crossed['c2-bins']).toBe('done')
  })

  it('crosses a page\'s lines in any order, ignoring `after`', () => {
    const ch: Chapter = {
      id: 'ch1',
      taskIds: ['T1'],
      title: 't',
      situation: 's',
      clock: { day: 'Wed', time: '8:15' },
      items: [
        { kind: 'action', id: 'a', text: 'a', taskId: 'T1', done: (e) => e.type === 'tab.selected' && e.tab === 'hive' },
        {
          kind: 'action',
          id: 'b',
          text: 'b',
          taskId: 'T1',
          after: 'a',
          hiddenWhileBlocked: true,
          done: (e) => e.type === 'tab.selected' && e.tab === 'calendar',
        },
      ],
    }
    expect(resolveItems(ch, 'present').some((i) => i.after)).toBe(false)
    expect(resolveItems(ch, 'test')[1].after).toBe('a')
    act(() => story().init('present', [ch]))
    act(() => story().begin())
    tap('tab.calendar')
    expect(story().crossed).toEqual({ b: 'done' })
  })
})
