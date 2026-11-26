import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'
import { currentScreen, useApp } from '@/app/store'

let events: BusEvent[] = []
let unsubscribe: () => void

beforeEach(() => {
  useApp.getState().reset()
  events = []
  unsubscribe = subscribe((e) => events.push(e))
})

afterEach(() => {
  unsubscribe()
  vi.useRealTimers()
})

describe('app store navigation', () => {
  it('selectTab emits tab.selected then screen.opened and resets the stack', () => {
    useApp.getState().push({ id: 'chore', choreId: 'vacuum' })
    events = []
    useApp.getState().selectTab('hive')
    expect(events).toEqual([
      { type: 'tab.selected', tab: 'hive' },
      { type: 'screen.opened', screen: 'hive', via: 'tab' },
    ])
    const s = useApp.getState()
    expect(s.tab).toBe('hive')
    expect(s.stack).toHaveLength(1)
    expect(currentScreen(s)).toEqual({ id: 'hive' })
  })

  it('push then pop emits screen.opened for each and reveals the tab root', () => {
    useApp.getState().push({ id: 'chore', choreId: 'vacuum' })
    expect(currentScreen(useApp.getState())).toEqual({ id: 'chore', choreId: 'vacuum' })
    useApp.getState().pop()
    expect(events).toEqual([
      { type: 'screen.opened', screen: 'chore', via: 'push', choreId: 'vacuum' },
      { type: 'screen.opened', screen: 'home', via: 'pop' },
    ])
    expect(useApp.getState().stack).toEqual([{ id: 'home' }])
  })

  it('pop on a tab root does nothing', () => {
    useApp.getState().pop()
    expect(events).toEqual([])
    expect(useApp.getState().stack).toHaveLength(1)
  })

  it('openSheet and closeSheet emit sheet events', () => {
    useApp.getState().openSheet('swap', 'trash')
    expect(useApp.getState().sheet).toEqual({ id: 'swap', choreId: 'trash' })
    useApp.getState().closeSheet()
    expect(useApp.getState().sheet).toBeNull()
    expect(events).toEqual([
      { type: 'sheet.opened', id: 'swap' },
      { type: 'sheet.closed', id: 'swap' },
    ])
  })

  it('tapLocked emits locked.tapped and shows the bubble for 2.2 s', () => {
    vi.useFakeTimers()
    useApp.getState().tapLocked('buzz.concern')
    expect(events).toEqual([{ type: 'locked.tapped', target: 'buzz.concern' }])
    expect(useApp.getState().lockedBubble).toMatchObject({ target: 'buzz.concern' })
    vi.advanceTimersByTime(2199)
    expect(useApp.getState().lockedBubble).not.toBeNull()
    vi.advanceTimersByTime(1)
    expect(useApp.getState().lockedBubble).toBeNull()
  })

  it('a second locked tap restarts the bubble timer', () => {
    vi.useFakeTimers()
    useApp.getState().tapLocked('buzz.concern')
    vi.advanceTimersByTime(2000)
    useApp.getState().tapLocked('calendar.day.Fri')
    vi.advanceTimersByTime(2000)
    expect(useApp.getState().lockedBubble).toMatchObject({ target: 'calendar.day.Fri' })
    vi.advanceTimersByTime(200)
    expect(useApp.getState().lockedBubble).toBeNull()
  })

  it('reset restores the seed, clears timers and emits nothing', () => {
    vi.useFakeTimers()
    const s = useApp.getState()
    s.selectTab('logbook')
    s.openSheet('add')
    s.setClock({ day: 'Wed', time: '18:40' })
    s.setQueen('Busy day in the hive!', 'proud')
    s.tapLocked('logbook.row')
    useApp.setState({ health: 40 })
    events = []
    useApp.getState().reset()
    expect(events).toEqual([])
    const r = useApp.getState()
    expect(r.health).toBe(68)
    expect(r.tab).toBe('home')
    expect(r.stack).toEqual([{ id: 'home' }])
    expect(r.sheet).toBeNull()
    expect(r.clock).toEqual({ day: 'Wed', time: '8:15' })
    expect(r.queen.mood).not.toBe('proud')
    expect(r.lockedBubble).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })
})
