import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'
import { useApp } from '@/app/store'
import { HiveholdApp } from '@/app/HiveholdApp'
import { SWAP_REPLY_MS } from '@/app/rules'
import { hexConfetti } from '@/app/celebrate'
import type { Notification } from '@/app/types'

// canvas-confetti needs a real canvas.
vi.mock('@/app/celebrate', () => ({ hexConfetti: vi.fn() }))

let events: BusEvent[] = []
let unsubscribe: () => void

beforeEach(() => {
  useApp.getState().reset()
  events = []
  unsubscribe = subscribe((e) => events.push(e))
  vi.mocked(hexConfetti).mockClear()
})

afterEach(() => {
  unsubscribe()
  useApp.getState().reset()
  vi.useRealTimers()
})

const el = (id: string) => document.querySelector(`[data-tap="${id}"]`)
const taps = () => events.filter((e) => e.type === 'ui.tap')

const TRASH: Notification = {
  id: 'trash',
  kind: 'trash',
  title: 'Bins night 🗑️',
  body: "Pickup is tomorrow at 7 am. Log it once they're out.",
  actions: ['log', 'snooze', 'swap'],
  collapsed: false,
}

describe('add chore', () => {
  it('adds a suggested chore in 4 taps', async () => {
    const user = userEvent.setup()
    render(<HiveholdApp />)
    for (const id of ['home.add', 'add.suggest.water-plants', 'add.day.Thu', 'add.save']) await user.click(el(id)!)
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'chore.added', name: 'Water plants', day: 'Thu', owner: 'maya' }),
    )
    expect(taps()).toHaveLength(4)
    expect(useApp.getState().sheet).toBeNull()
    expect(useApp.getState().queen).toEqual({ line: 'Added. The hive thanks you.', mood: 'cheerful' })
  })

  it('runs the day chips from tomorrow through Sunday and saves nothing until name and day are set', async () => {
    const user = userEvent.setup()
    render(<HiveholdApp />)
    await user.click(el('home.add')!)
    const days = [...document.querySelectorAll('[data-tap^="add.day."]')].map((d) => d.getAttribute('data-tap'))
    expect(days).toEqual(['Thu', 'Fri', 'Sat', 'Sun'].map((d) => `add.day.${d}`))
    await user.click(el('add.save')!)
    await user.type(screen.getByRole('textbox'), 'Descale kettle')
    await user.click(el('add.save')!)
    expect(events.some((e) => e.type === 'chore.added')).toBe(false)
    await user.click(el('add.owner.sam')!)
    await user.click(el('add.day.Sat')!)
    await user.click(el('add.save')!)
    expect(events).toContainEqual(
      expect.objectContaining({ type: 'chore.added', name: 'Descale kettle', day: 'Sat', owner: 'sam' }),
    )
  })

  it('offers exactly Thu to Sun at the chapter 2 clock (Wed 6:40 pm)', async () => {
    const user = userEvent.setup()
    useApp.getState().setClock({ day: 'Wed', time: '18:40' })
    render(<HiveholdApp />)
    await user.click(el('home.add')!)
    const days = [...document.querySelectorAll('[data-tap^="add.day."]')].map((d) => d.getAttribute('data-tap'))
    expect(days).toEqual(['add.day.Thu', 'add.day.Fri', 'add.day.Sat', 'add.day.Sun'])
  })

  it('closes on cancel', async () => {
    const user = userEvent.setup()
    render(<HiveholdApp />)
    await user.click(el('home.add')!)
    await user.click(el('add.cancel')!)
    expect(useApp.getState().sheet).toBeNull()
    expect(events).toContainEqual({ type: 'sheet.closed', id: 'add' })
  })
})

describe('swap', () => {
  it('asks Jordan to cover the vacuuming and shows the accepted banner', async () => {
    // Only timeouts, still ticking in real time: motion's frame loop and user-event's act() need both.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true })
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<HiveholdApp />)
    await user.click(el('home.chore.vacuum.open')!)
    await user.click(el('chore.vacuum.swap')!)
    expect(screen.getByText('Who can cover?')).toBeInTheDocument()
    expect(screen.getByText('Free Fri')).toBeInTheDocument()
    expect(screen.getByText('Busy Fri')).toBeInTheDocument()
    expect(screen.getByText('Away')).toBeInTheDocument()
    expect(el('swap.offer.dishes')).not.toBeInTheDocument()
    await user.click(el('swap.person.jordan')!)
    expect(el('swap.offer.dishes')).toBeInTheDocument()
    await user.click(el('swap.send')!)
    expect(events).toContainEqual({ type: 'swap.requested', choreId: 'vacuum', to: 'jordan', offer: null })
    expect(taps()).toHaveLength(4)
    await act(() => vi.advanceTimersByTimeAsync(SWAP_REPLY_MS))
    expect(screen.getByText(/Jordan accepted/)).toBeInTheDocument()
    expect(hexConfetti).toHaveBeenCalledTimes(1)
    // No actions on a swap result, and it leaves on its own after 4 s.
    expect(document.querySelector('[data-tap^="banner.swap-accepted-1."]')).toBeNull()
    await act(() => vi.advanceTimersByTimeAsync(4000))
    expect(useApp.getState().notifications).toEqual([])
  })
})

describe('banners', () => {
  it('shows the trash banner with three actions, and Log it logs from the banner', async () => {
    const user = userEvent.setup()
    render(<HiveholdApp />)
    act(() => useApp.getState().showNotification(TRASH))
    expect(screen.getByText('Hivehold · now')).toBeInTheDocument()
    expect(screen.getByText('Bins night 🗑️')).toBeInTheDocument()
    for (const a of ['log', 'snooze', 'swap']) expect(el(`banner.trash.${a}`)).toBeInTheDocument()
    await user.click(el('banner.trash.log')!)
    expect(events).toContainEqual(expect.objectContaining({ type: 'chore.logged', choreId: 'trash', source: 'banner' }))
  })

  it('treats Ask to swap as locked', async () => {
    const user = userEvent.setup()
    render(<HiveholdApp />)
    act(() => useApp.getState().showNotification(TRASH))
    await user.click(el('banner.trash.swap')!)
    expect(events).toContainEqual({ type: 'locked.tapped', target: 'banner.trash.swap' })
  })

  it('collapses to a pill that opens again', async () => {
    const user = userEvent.setup()
    render(<HiveholdApp />)
    act(() => {
      useApp.getState().showNotification(TRASH)
      useApp.getState().collapseNotification('trash')
    })
    expect(el('banner.trash.log')).toBeNull()
    await user.click(el('banner.trash.open')!)
    expect(el('banner.trash.log')).toBeInTheDocument()
  })
})

describe('shallow tabs', () => {
  it('locks Raise a concern on Buzz', async () => {
    const user = userEvent.setup()
    render(<HiveholdApp />)
    await user.click(el('tab.buzz')!)
    await user.click(el('buzz.concern')!)
    expect(events).toContainEqual({ type: 'locked.tapped', target: 'buzz.concern' })
  })

  it('lists logbook rows newest first with the on-behalf note', async () => {
    const user = userEvent.setup()
    render(<HiveholdApp />)
    await user.click(el('tab.logbook')!)
    expect(screen.getByText("Emptied the compost bin · on Priya's behalf")).toBeInTheDocument()
    const rows = [...document.querySelectorAll('[data-tap^="logbook.row."]')]
    expect(rows).toHaveLength(10)
    expect(rows[0]).toHaveAttribute('data-tap', 'logbook.row.l10')
    await user.click(rows[0])
    expect(events).toContainEqual({ type: 'locked.tapped', target: 'logbook.row.l10' })
  })

  it("shows the week on Calendar with today's chores", async () => {
    const user = userEvent.setup()
    render(<HiveholdApp />)
    await user.click(el('tab.calendar')!)
    expect(document.querySelector('[aria-current="date"]')).toHaveTextContent('Wed')
    expect(el('calendar.day.Wed')).toContainElement(document.querySelector('[aria-current="date"]') as HTMLElement)
    expect(el('calendar.chore.trash')).toHaveTextContent('Take out trash & recycling')
    expect(el('calendar.chore.vacuum')).toBeNull()
    await user.click(el('calendar.day.Fri')!)
    expect(events).toContainEqual({ type: 'locked.tapped', target: 'calendar.day.Fri' })
  })
})
