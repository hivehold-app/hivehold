import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emit, subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'
import { useApp } from '@/app/store'
import { REMINDER, startTrashReminder, triggerTrashReminder } from '@/app/reminders'

let events: BusEvent[] = []
let unsubscribe: () => void
let stop: () => void

const shown = () => events.filter((e) => e.type === 'notification.shown' && e.id === 'trash').length
const trashNotif = () => useApp.getState().notifications.find((n) => n.id === 'trash')

beforeEach(() => {
  vi.useFakeTimers()
  useApp.getState().reset()
  useApp.getState().setClock({ day: 'Wed', time: '18:40' })
  events = []
  unsubscribe = subscribe((e) => events.push(e))
  stop = startTrashReminder()
})

afterEach(() => {
  stop()
  unsubscribe()
  useApp.getState().reset()
  vi.useRealTimers()
})

describe('trash reminder', () => {
  it('shows 5 s after the add sheet opens, then every 30 s until trash is logged', () => {
    emit({ type: 'sheet.opened', id: 'add' })
    vi.advanceTimersByTime(4999)
    expect(shown()).toBe(0)
    vi.advanceTimersByTime(1)
    expect(shown()).toBe(1)
    expect(trashNotif()).toEqual({
      id: 'trash',
      kind: 'trash',
      title: 'Bins night 🗑️',
      body: "Pickup is tomorrow at 7 am. Log it once they're out.",
      actions: ['log', 'snooze', 'swap'],
      collapsed: false,
    })
    vi.advanceTimersByTime(30000)
    expect(shown()).toBe(2)
    expect(useApp.getState().notifications).toHaveLength(1)
    useApp.getState().logChore('trash', 'banner')
    vi.advanceTimersByTime(60000)
    expect(shown()).toBe(2)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('collapses the banner after 8 s', () => {
    vi.advanceTimersByTime(REMINDER.fallbackMs + REMINDER.collapseMs - 1)
    expect(trashNotif()?.collapsed).toBe(false)
    vi.advanceTimersByTime(1)
    expect(trashNotif()?.collapsed).toBe(true)
  })

  it('falls back to 20 s when the add sheet never opens', () => {
    vi.advanceTimersByTime(19999)
    expect(shown()).toBe(0)
    vi.advanceTimersByTime(1)
    expect(shown()).toBe(1)
  })

  it('an add sheet opened after the first banner adds no extra one', () => {
    vi.advanceTimersByTime(20000)
    emit({ type: 'sheet.opened', id: 'add' })
    vi.advanceTimersByTime(29999)
    expect(shown()).toBe(1)
  })

  it('logging trash before any banner means nothing ever shows', () => {
    vi.advanceTimersByTime(10000)
    useApp.getState().logChore('trash', 'home')
    vi.advanceTimersByTime(120000)
    expect(shown()).toBe(0)
  })

  it('snooze re-shows after 20 s, then resumes the 30 s cycle', () => {
    vi.advanceTimersByTime(20000)
    useApp.getState().notificationAction('trash', 'snooze')
    expect(trashNotif()).toBeUndefined()
    vi.advanceTimersByTime(19999)
    expect(shown()).toBe(1)
    vi.advanceTimersByTime(1)
    expect(shown()).toBe(2)
    vi.advanceTimersByTime(30000)
    expect(shown()).toBe(3)
  })

  it('reset stops the reminder, including its bus subscription', () => {
    useApp.getState().reset()
    vi.advanceTimersByTime(60000)
    emit({ type: 'sheet.opened', id: 'add' })
    vi.advanceTimersByTime(60000)
    expect(shown()).toBe(0)
  })

  it('stopping it takes down a banner still showing', () => {
    vi.advanceTimersByTime(REMINDER.fallbackMs + REMINDER.collapseMs)
    expect(trashNotif()?.collapsed).toBe(true)
    stop()
    expect(trashNotif()).toBeUndefined()
    vi.advanceTimersByTime(REMINDER.repeatMs * 3)
    expect(shown()).toBe(1)
  })
})

describe('trash reminder, untimed (present mode)', () => {
  beforeEach(() => {
    stop()
    stop = startTrashReminder({ timed: false })
  })

  it('never drops on its own, add sheet or not', () => {
    emit({ type: 'sheet.opened', id: 'add' })
    vi.advanceTimersByTime(REMINDER.fallbackMs * 10)
    expect(shown()).toBe(0)
  })

  it('drops once per trigger, collapses after 8 s, and never repeats', () => {
    triggerTrashReminder()
    expect(shown()).toBe(1)
    vi.advanceTimersByTime(REMINDER.collapseMs)
    expect(trashNotif()?.collapsed).toBe(true)
    vi.advanceTimersByTime(REMINDER.repeatMs * 3)
    expect(shown()).toBe(1)
    triggerTrashReminder()
    expect(shown()).toBe(2)
    expect(trashNotif()?.collapsed).toBe(false)
  })

  it('a snooze only dismisses the banner', () => {
    triggerTrashReminder()
    useApp.getState().notificationAction('trash', 'snooze')
    expect(trashNotif()).toBeUndefined()
    vi.advanceTimersByTime(REMINDER.snoozeMs * 3)
    expect(shown()).toBe(1)
  })

  it('with no reminder running (another page), drops a one-off banner that collapses and never repeats', () => {
    stop()
    triggerTrashReminder()
    expect(shown()).toBe(1)
    vi.advanceTimersByTime(REMINDER.collapseMs)
    expect(trashNotif()?.collapsed).toBe(true)
    vi.advanceTimersByTime(REMINDER.repeatMs * 3)
    expect(shown()).toBe(1)
  })

  it('once the trash is logged, "Log it" just takes the banner down', () => {
    useApp.getState().logChore('trash', 'home')
    const { streak } = useApp.getState().people.find((p) => p.id === 'maya')!
    triggerTrashReminder()
    expect(shown()).toBe(1)
    useApp.getState().notificationAction('trash', 'log')
    expect(trashNotif()).toBeUndefined()
    expect(useApp.getState().people.find((p) => p.id === 'maya')!.streak).toBe(streak)
  })
})
