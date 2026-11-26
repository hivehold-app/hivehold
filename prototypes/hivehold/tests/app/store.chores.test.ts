import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'
import type { Notification } from '@/app/types'
import { useApp } from '@/app/store'
import { SWAP_REPLY_MS } from '@/app/reminders'

let events: BusEvent[] = []
let unsubscribe: () => void

const chore = (id: string) => useApp.getState().chores.find((c) => c.id === id)!
const person = (id: string) => useApp.getState().people.find((p) => p.id === id)!
const ofType = (type: BusEvent['type']) => events.filter((e) => e.type === type)

const trash: Notification = {
  id: 'trash',
  kind: 'trash',
  title: 'Bins night 🗑️',
  body: "Pickup is tomorrow at 7 am. Log it once they're out.",
  actions: ['log', 'snooze', 'swap'],
  collapsed: false,
}

beforeEach(() => {
  vi.useFakeTimers()
  useApp.getState().reset()
  events = []
  unsubscribe = subscribe((e) => events.push(e))
})

afterEach(() => {
  unsubscribe()
  useApp.getState().reset()
  vi.useRealTimers()
})

describe('logChore', () => {
  it('logs trash on time at Wed 18:40', () => {
    useApp.getState().setClock({ day: 'Wed', time: '18:40' })
    useApp.getState().logChore('trash', 'home')
    const s = useApp.getState()
    expect(s.health).toBe(74)
    expect(person('maya').streak).toBe(7)
    expect(chore('trash').doneAt).toEqual({ day: 'Wed', time: '18:40' })
    expect(s.logbook[0]).toEqual({ id: 'l11', who: 'maya', what: 'Took out trash & recycling', when: 'Wed 6:40 pm' })
    expect(s.queen).toEqual({ line: 'On time. The hive hums.', mood: 'proud' })
    expect(events).toContainEqual({ type: 'chore.logged', choreId: 'trash', source: 'home', onTime: true })
  })

  it('a late log resets the streak, keeps health and sounds concerned', () => {
    useApp.getState().setClock({ day: 'Wed', time: '21:30' })
    useApp.getState().logChore('trash', 'detail')
    expect(useApp.getState().health).toBe(68)
    expect(person('maya').streak).toBe(0)
    expect(useApp.getState().queen.mood).toBe('concerned')
    expect(events).toContainEqual({ type: 'chore.logged', choreId: 'trash', source: 'detail', onTime: false })
  })

  it('dismisses the trash notification', () => {
    const s = useApp.getState()
    s.showNotification(trash)
    s.setClock({ day: 'Wed', time: '18:40' })
    s.logChore('trash', 'home')
    expect(useApp.getState().notifications).toEqual([])
    expect(events).toContainEqual({ type: 'notification.dismissed', id: 'trash' })
  })

  it('ignores a chore that is already done', () => {
    useApp.getState().logChore('counters', 'hive')
    expect(useApp.getState().health).toBe(68)
    expect(events).toEqual([])
  })
})

describe('addChore', () => {
  it('adds chores with incrementing ids and emits chore.added', () => {
    const id = useApp.getState().addChore({ name: 'Water the plants', day: 'Thu', owner: 'maya' })
    expect(id).toBe('added-1')
    expect(chore('added-1')).toEqual({ id: 'added-1', name: 'Water the plants', day: 'Thu', owner: 'maya' })
    expect(events).toEqual([
      { type: 'chore.added', choreId: 'added-1', name: 'Water the plants', day: 'Thu', owner: 'maya' },
    ])
    expect(useApp.getState().addChore({ name: 'Descale the kettle', day: 'Sat', owner: 'sam' })).toBe('added-2')
  })

  it('logging an added chore falls back to its name with a tick', () => {
    useApp.getState().addChore({ name: 'Water the plants', day: 'Thu', owner: 'maya' })
    useApp.getState().logChore('added-1', 'home')
    expect(useApp.getState().logbook[0].what).toBe('Water the plants ✓')
  })
})

describe('requestSwap', () => {
  it('Jordan accepts the vacuum after the reply delay', () => {
    const s = useApp.getState()
    s.setClock({ day: 'Wed', time: '18:40' })
    s.logChore('trash', 'home')
    events = []
    s.requestSwap('vacuum', 'jordan', null)
    expect(events).toEqual([{ type: 'swap.requested', choreId: 'vacuum', to: 'jordan', offer: null }])
    expect(useApp.getState().pendingSwap).toEqual({ choreId: 'vacuum', to: 'jordan', offer: null, status: 'waiting' })
    vi.advanceTimersByTime(SWAP_REPLY_MS - 1)
    expect(chore('vacuum').owner).toBe('maya')
    vi.advanceTimersByTime(1)
    const r = useApp.getState()
    expect(chore('vacuum')).toMatchObject({ owner: 'jordan', coveredFor: 'maya' })
    expect(chore('dishes').owner).toBe('jordan')
    expect(r.health).toBe(76)
    expect(r.pendingSwap).toBeNull()
    expect(r.queen.mood).toBe('cheerful')
    expect(r.logbook[0]).toMatchObject({ who: 'jordan', what: "Jordan covers Vacuum · on Maya's behalf" })
    expect(r.notifications).toContainEqual({
      id: 'swap-accepted-1',
      kind: 'swap-accepted',
      title: 'Jordan accepted 🎉',
      body: "Jordan's got Friday's vacuuming.",
      actions: [],
      collapsed: false,
    })
    expect(ofType('swap.accepted')).toEqual([{ type: 'swap.accepted', choreId: 'vacuum', by: 'jordan' }])
    expect(ofType('notification.shown')).toEqual([{ type: 'notification.shown', id: 'swap-accepted-1' }])
  })

  it('Sam declines, then Jordan accepts with dishes in return', () => {
    useApp.getState().requestSwap('vacuum', 'sam', null)
    vi.advanceTimersByTime(SWAP_REPLY_MS)
    expect(chore('vacuum').owner).toBe('maya')
    expect(useApp.getState().pendingSwap).toEqual({ choreId: 'vacuum', to: 'sam', offer: null, status: 'declined' })
    expect(useApp.getState().notifications).toContainEqual(
      expect.objectContaining({ id: 'swap-declined-1', kind: 'swap-declined', title: "Sam can't this time" }),
    )
    expect(ofType('swap.declined')).toEqual([{ type: 'swap.declined', choreId: 'vacuum', by: 'sam' }])

    useApp.getState().requestSwap('vacuum', 'jordan', 'dishes')
    expect(useApp.getState().pendingSwap).toMatchObject({ to: 'jordan', status: 'waiting' })
    vi.advanceTimersByTime(SWAP_REPLY_MS)
    expect(chore('vacuum').owner).toBe('jordan')
    expect(chore('dishes').owner).toBe('maya')
    expect(useApp.getState().health).toBe(70)
    expect(useApp.getState().notifications.map((n) => n.id)).toContain('swap-accepted-2')
  })

  it('a new request replaces a pending one', () => {
    useApp.getState().requestSwap('vacuum', 'sam', null)
    useApp.getState().requestSwap('vacuum', 'jordan', null)
    vi.advanceTimersByTime(SWAP_REPLY_MS)
    expect(ofType('swap.declined')).toEqual([])
    expect(chore('vacuum').owner).toBe('jordan')
  })

  it('reset cancels a pending swap reply', () => {
    useApp.getState().requestSwap('vacuum', 'jordan', null)
    useApp.getState().reset()
    vi.advanceTimersByTime(SWAP_REPLY_MS)
    expect(chore('vacuum').owner).toBe('maya')
    expect(ofType('swap.accepted')).toEqual([])
  })
})

describe('notifications', () => {
  it('re-showing an id replaces and uncollapses it, emitting each time', () => {
    const s = useApp.getState()
    s.showNotification(trash)
    s.collapseNotification('trash')
    expect(useApp.getState().notifications[0].collapsed).toBe(true)
    s.showNotification(trash)
    expect(useApp.getState().notifications).toEqual([trash])
    expect(ofType('notification.shown')).toHaveLength(2)
  })

  it('log action logs trash from the banner', () => {
    const s = useApp.getState()
    s.setClock({ day: 'Wed', time: '18:40' })
    s.showNotification(trash)
    s.notificationAction('trash', 'log')
    expect(events).toContainEqual({ type: 'notification.action', id: 'trash', action: 'log' })
    expect(events).toContainEqual({ type: 'chore.logged', choreId: 'trash', source: 'banner', onTime: true })
    expect(useApp.getState().notifications).toEqual([])
  })

  it('snooze action dismisses the banner', () => {
    useApp.getState().showNotification(trash)
    useApp.getState().notificationAction('trash', 'snooze')
    expect(useApp.getState().notifications).toEqual([])
    expect(events.slice(-2)).toEqual([
      { type: 'notification.action', id: 'trash', action: 'snooze' },
      { type: 'notification.dismissed', id: 'trash' },
    ])
  })

  it('swap action on trash is locked', () => {
    useApp.getState().showNotification(trash)
    useApp.getState().notificationAction('trash', 'swap')
    expect(events).toContainEqual({ type: 'locked.tapped', target: 'banner.trash.swap' })
    expect(useApp.getState().notifications).toHaveLength(1)
  })
})
