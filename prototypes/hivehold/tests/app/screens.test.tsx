import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'
import { useApp } from '@/app/store'
import { HiveholdApp } from '@/app/HiveholdApp'
import { Hive } from '@/app/screens/Hive'

let events: BusEvent[] = []
let unsubscribe: () => void

beforeEach(() => {
  useApp.getState().reset()
  events = []
  unsubscribe = subscribe((e) => events.push(e))
})

afterEach(() => {
  unsubscribe()
  useApp.getState().reset()
})

const tap = (container: HTMLElement, id: string) => userEvent.click(container.querySelector(`[data-tap="${id}"]`)!)

describe('Home', () => {
  it('shows trash under Today and the late bathroom in the hive card', async () => {
    const { container } = render(<HiveholdApp />)
    const today = screen.getByRole('region', { name: 'Today' })
    expect(within(today).getByText('Take out trash & recycling')).toBeInTheDocument()
    const holdingBack = screen.getByRole('region', { name: 'Holding the hive back' })
    expect(within(holdingBack).getByText('Clean bathroom')).toBeInTheDocument()
    expect(within(holdingBack).getByText('1 day late')).toBeInTheDocument()
    // Others' chores no longer appear in "Your chores".
    expect(container.querySelector('[data-tap="home.chore.bathroom.open"]')).not.toBeInTheDocument()
    await tap(container, 'home.late.bathroom.open')
    expect(useApp.getState().stack).toEqual([{ id: 'home' }, { id: 'chore', choreId: 'bathroom' }])
    // Empty groups are hidden.
    expect(screen.queryByRole('region', { name: 'Late' })).not.toBeInTheDocument()
  })

  it('checks off a chore from Home', async () => {
    const { container } = render(<HiveholdApp />)
    await tap(container, 'home.chore.trash.check')
    expect(events).toContainEqual({ type: 'chore.logged', choreId: 'trash', source: 'home', onTime: true })
    expect(container.querySelector('[data-tap="home.chore.trash.check"]')).not.toBeInTheDocument()
    expect(screen.getByText('Take out trash & recycling')).toHaveClass('line-through')
  })

  it('plays the check-off animation on the first Home screen', async () => {
    const { container } = render(<HiveholdApp />)
    await tap(container, 'home.chore.trash.check')
    // The tick starts undrawn and draws in; a blocked mount animation would show it complete at once.
    const tick = container.querySelector('li svg path[stroke="white"]')!
    expect(tick.getAttribute('stroke-dasharray')).toMatch(/^0 /)
  })

  it('opens chore detail with a Swap button', async () => {
    const { container } = render(<HiveholdApp />)
    await tap(container, 'home.chore.vacuum.open')
    expect(useApp.getState().stack).toEqual([{ id: 'home' }, { id: 'chore', choreId: 'vacuum' }])
    expect(await screen.findByRole('button', { name: 'Swap' })).toHaveAttribute('data-tap', 'chore.vacuum.swap')
  })

  it('treats the settings gear as locked', async () => {
    const { container } = render(<HiveholdApp />)
    await tap(container, 'home.settings')
    expect(events).toContainEqual({ type: 'locked.tapped', target: 'home.settings' })
    expect(useApp.getState().stack).toEqual([{ id: 'home' }])
  })

  it('opens the add sheet from +', async () => {
    const { container } = render(<HiveholdApp />)
    await tap(container, 'home.add')
    expect(useApp.getState().sheet).toEqual({ id: 'add' })
  })

  it('says "Late" for same-day lateness and counts whole days otherwise', () => {
    useApp.getState().setClock({ day: 'Wed', time: '21:30' })
    const { unmount } = render(<HiveholdApp />)
    const late = screen.getByRole('region', { name: 'Late' })
    expect(within(late).getByText('Late', { selector: 'button span' })).toBeInTheDocument()
    expect(within(late).queryByText(/day late/)).not.toBeInTheDocument()
    unmount()
    useApp.getState().setClock({ day: 'Thu', time: '9:00' })
    render(<HiveholdApp />)
    expect(screen.getByText('2 days late')).toBeInTheDocument()
  })
})

describe('Hive', () => {
  it("shows Sam's late bathroom on his card, in seed order", () => {
    render(<Hive />)
    const cards = screen.getAllByRole('article')
    expect(cards.map((c) => c.getAttribute('aria-label'))).toEqual(['Maya', 'Jordan', 'Sam', 'Priya'])
    expect(within(cards[2]).getByText('Clean bathroom')).toBeInTheDocument()
    expect(within(cards[2]).getByText('1 day late')).toBeInTheDocument()
    // Done chores are left off.
    expect(within(cards[1]).queryByText('Wipe kitchen counters')).not.toBeInTheDocument()
  })

  it('checks off from Hive, shows the check, then removes the row', async () => {
    const { container } = render(<Hive />)
    await tap(container, 'hive.chore.trash.check')
    expect(events).toContainEqual({ type: 'chore.logged', choreId: 'trash', source: 'hive', onTime: true })
    // The row lingers, done, before it exits.
    expect(screen.getByText('Take out trash & recycling')).toHaveClass('line-through')
    await waitFor(() => expect(screen.queryByText('Take out trash & recycling')).not.toBeInTheDocument(), {
      timeout: 2000,
    })
  })

  it('locks the person header', async () => {
    const { container } = render(<Hive />)
    await tap(container, 'hive.person.sam')
    expect(events).toContainEqual({ type: 'locked.tapped', target: 'hive.person.sam' })
  })
})

describe('ChoreDetail', () => {
  it('logs from detail and goes back', async () => {
    const { container } = render(<HiveholdApp />)
    await tap(container, 'home.chore.trash.open')
    await tap(container, 'chore.trash.log')
    expect(events).toContainEqual({ type: 'chore.logged', choreId: 'trash', source: 'detail', onTime: true })
    expect(useApp.getState().stack).toEqual([{ id: 'home' }])
  })

  it('opens the swap sheet and shows the waiting state', async () => {
    const { container } = render(<HiveholdApp />)
    await tap(container, 'home.chore.vacuum.open')
    await tap(container, 'chore.vacuum.swap')
    expect(useApp.getState().sheet).toEqual({ id: 'swap', choreId: 'vacuum' })
    useApp.setState({ pendingSwap: { choreId: 'vacuum', to: 'jordan', offer: null, status: 'waiting' } })
    expect(await screen.findByText('Waiting for Jordan…')).toBeInTheDocument()
    expect(container.querySelector('[data-tap="chore.vacuum.swap"]')).not.toBeInTheDocument()
  })

  it('has no log or swap for other people’s chores, and goes back', async () => {
    const { container } = render(<HiveholdApp />)
    await tap(container, 'home.chore.bathroom.open')
    expect(container.querySelector('[data-tap="chore.bathroom.log"]')).not.toBeInTheDocument()
    expect(container.querySelector('[data-tap="chore.bathroom.swap"]')).not.toBeInTheDocument()
    await tap(container, 'chore.back')
    expect(useApp.getState().stack).toEqual([{ id: 'home' }])
  })
})
