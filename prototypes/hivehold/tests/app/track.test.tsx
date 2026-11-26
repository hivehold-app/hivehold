import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'
import { useApp } from '@/app/store'
import { DeadTapCatcher, Tappable } from '@/app/track'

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

describe('Tappable', () => {
  it('emits ui.tap with the current screen and calls onTap', async () => {
    const onTap = vi.fn()
    render(
      <Tappable id="x" onTap={onTap}>
        Go
      </Tappable>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Go' }))
    expect(events).toEqual([{ type: 'ui.tap', target: 'x', screen: 'home' }])
    expect(onTap).toHaveBeenCalledTimes(1)
  })

  it('when locked emits ui.tap and locked.tapped but never calls onTap', async () => {
    const onTap = vi.fn()
    render(
      <Tappable id="buzz.concern" locked onTap={onTap}>
        Raise a concern
      </Tappable>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Raise a concern' }))
    expect(events).toEqual([
      { type: 'ui.tap', target: 'buzz.concern', screen: 'home' },
      { type: 'locked.tapped', target: 'buzz.concern' },
    ])
    expect(onTap).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Raise a concern' })).toHaveAttribute('aria-disabled', 'true')
    expect(useApp.getState().lockedBubble).toMatchObject({ target: 'buzz.concern' })
  })

  it('renders a div with data-tap when as="div"', () => {
    render(
      <Tappable id="home.meter" as="div">
        Meter
      </Tappable>,
    )
    const el = screen.getByText('Meter')
    expect(el.tagName).toBe('DIV')
    expect(el).toHaveAttribute('data-tap', 'home.meter')
  })
})

describe('DeadTapCatcher', () => {
  it('emits ui.deadTap for plain text but not for a Tappable', async () => {
    render(
      <DeadTapCatcher>
        <p>Just some words</p>
        <Tappable id="home.add">
          <span>Add a chore</span>
        </Tappable>
      </DeadTapCatcher>,
    )
    await userEvent.click(screen.getByText('Just some words'))
    expect(events).toEqual([{ type: 'ui.deadTap', screen: 'home', x: expect.any(Number), y: expect.any(Number) }])
    events = []
    await userEvent.click(screen.getByText('Add a chore'))
    expect(events).toEqual([{ type: 'ui.tap', target: 'home.add', screen: 'home' }])
  })

  it('locates a dead tap relative to the catcher box', () => {
    const { container } = render(
      <DeadTapCatcher>
        <p>Just some words</p>
      </DeadTapCatcher>,
    )
    const catcher = container.firstElementChild as HTMLElement
    vi.spyOn(catcher, 'getBoundingClientRect').mockReturnValue(DOMRect.fromRect({ x: 100, y: 50, width: 393, height: 852 }))
    fireEvent.pointerDown(screen.getByText('Just some words'), { clientX: 130.4, clientY: 80.6 })
    expect(events).toEqual([{ type: 'ui.deadTap', screen: 'home', x: 30, y: 31 }])
  })
})
