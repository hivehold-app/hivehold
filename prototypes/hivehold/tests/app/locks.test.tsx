import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'
import { isLockedTarget, matchesLock } from '@/app/locks'
import { useApp } from '@/app/store'
import { Tappable } from '@/app/track'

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

describe('matchesLock', () => {
  it('matches "*" against exactly one segment', () => {
    expect(matchesLock('*.chore.*.check', 'home.chore.trash.check')).toBe(true)
    expect(matchesLock('*.chore.*.check', 'hive.chore.vacuum.check')).toBe(true)
    expect(matchesLock('chore.vacuum.log', 'chore.vacuum.log')).toBe(true)
  })

  it('needs the same number of segments and equal literal segments', () => {
    expect(matchesLock('*.add', 'add.save')).toBe(false)
    expect(matchesLock('chore.*.log', 'chore.trash.log.x')).toBe(false)
    expect(matchesLock('chore.vacuum.log', 'chore.trash.log')).toBe(false)
  })

  it('isLockedTarget is true when any pattern matches', () => {
    expect(isLockedTarget(['*.add', 'chore.*.swap'], 'chore.trash.swap')).toBe(true)
    expect(isLockedTarget(['*.add'], 'chore.trash.swap')).toBe(false)
    expect(isLockedTarget([], 'home.add')).toBe(false)
  })
})

describe('store locks', () => {
  it('starts empty, setLocks emits nothing, reset clears them', () => {
    expect(useApp.getState().locks).toEqual([])
    useApp.getState().setLocks(['*.add'])
    expect(useApp.getState().locks).toEqual(['*.add'])
    expect(events).toEqual([])
    useApp.getState().reset()
    expect(useApp.getState().locks).toEqual([])
  })

  it('goHome returns to the Home root with no sheet and emits nothing', () => {
    const app = useApp.getState()
    app.selectTab('hive')
    app.push({ id: 'chore', choreId: 'vacuum' })
    app.openSheet('add')
    events = []
    useApp.getState().goHome()
    const s = useApp.getState()
    expect(s.tab).toBe('home')
    expect(s.stack).toEqual([{ id: 'home' }])
    expect(s.sheet).toBeNull()
    expect(events).toEqual([])
  })
})

describe('Tappable with pattern locks', () => {
  it('locks an id matched by a pattern: locked.tapped, no onTap, aria-disabled', () => {
    const onTap = vi.fn()
    render(
      <Tappable id="home.add" onTap={onTap}>
        Add
      </Tappable>,
    )
    const button = screen.getByRole('button', { name: 'Add' })
    expect(button).not.toHaveAttribute('aria-disabled')
    act(() => useApp.getState().setLocks(['*.add']))
    expect(button).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(button)
    expect(events).toEqual([
      { type: 'ui.tap', target: 'home.add', screen: 'home' },
      { type: 'locked.tapped', target: 'home.add' },
    ])
    expect(onTap).not.toHaveBeenCalled()
    act(() => useApp.getState().setLocks([]))
    fireEvent.click(button)
    expect(onTap).toHaveBeenCalledTimes(1)
  })
})
