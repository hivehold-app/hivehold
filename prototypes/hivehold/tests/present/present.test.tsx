import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { emit } from '@/events/bus'
import { useApp } from '@/app/store'
import { useStory } from '@/story/engine'
import { sound } from '@/shell/sound'
import { PresentApp } from '@/present/PresentApp'
import { useIdleReset } from '@/present/useIdleReset'

// canvas-confetti needs a real canvas.
vi.mock('@/app/celebrate', () => ({ hexConfetti: vi.fn() }))

const LATE = 'which household chore is overdue?'
const TODAY = 'which of your chores is due today?'
const line = (text: string) => screen.getByText(text).closest('[data-note-line]')
const openNotebook = () => fireEvent.click(screen.getByRole('button', { name: 'open the notebook' }))

beforeEach(() => {
  useApp.getState().reset()
})

afterEach(() => {
  useStory.getState().restart()
  sound.setEnabled(true)
  vi.useRealTimers()
})

describe('PresentApp', () => {
  it('starts on the cover in present mode', () => {
    render(<PresentApp />)
    expect(useStory.getState().mode).toBe('present')
    expect(useStory.getState().phase).toBe('cover')
  })

  it('"stuck?" reveals the current item\'s hint', () => {
    render(<PresentApp />)
    openNotebook()
    const hint = "Find the chore that's marked late and open it."
    expect(screen.queryByText(hint)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'stuck?' }))
    expect(screen.getByText(hint)).toBeInTheDocument()
  })

  it('moves the hint on to the next open item once one is crossed', () => {
    render(<PresentApp />)
    openNotebook()
    fireEvent.click(screen.getByRole('button', { name: 'stuck?' }))
    act(() => emit({ type: 'screen.opened', screen: 'chore', via: 'push', choreId: 'bathroom' }))
    // Opening the late chore answers both "which" and "whose", so the hint skips to the trash.
    expect(screen.getByText("Your own chores sit at the top — open tonight's one.")).toBeInTheDocument()
  })

  it('"start over" resets the story to the cover', () => {
    render(<PresentApp />)
    openNotebook()
    fireEvent.click(screen.getByRole('button', { name: 'start over' }))
    expect(useStory.getState().phase).toBe('cover')
  })

  it('"play again" on the ending page returns to the cover', () => {
    render(<PresentApp />)
    openNotebook()
    act(() => useStory.setState({ phase: 'ending' }))
    expect(screen.getByText('the hive is happy :)')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'play again' }))
    expect(useStory.getState().phase).toBe('cover')
  })

  it('folds a revealed hint away when the story starts over', () => {
    render(<PresentApp />)
    openNotebook()
    fireEvent.click(screen.getByRole('button', { name: 'stuck?' }))
    fireEvent.click(screen.getByRole('button', { name: 'start over' }))
    openNotebook()
    expect(screen.queryByText("Find the chore that's marked late and open it.")).toBeNull()
    expect(screen.getByRole('button', { name: 'stuck?' })).toBeInTheDocument()
  })

  it('drops the trash banner only from the desk control, on any page', () => {
    vi.useFakeTimers()
    render(<PresentApp />)
    const remind = () => fireEvent.click(screen.getByRole('button', { name: '🔔 send reminder' }))
    const banners = () => useApp.getState().notifications.map((n) => n.id)
    remind() // the cover
    expect(banners()).toEqual(['trash'])
    act(() => useApp.getState().dismissNotification('trash'))
    openNotebook()
    act(() => useStory.getState().jumpTo(1))
    act(() => vi.advanceTimersByTime(60_000))
    expect(banners()).toEqual([])
    remind() // bins night
    expect(banners()).toEqual(['trash'])
    act(() => useApp.getState().notificationAction('trash', 'log'))
    act(() => useStory.getState().jumpTo(3))
    remind() // a later page, trash already out
    expect(banners()).toEqual(['trash'])
  })

  it('toggles sound, on by default', () => {
    render(<PresentApp />)
    fireEvent.click(screen.getByRole('button', { name: 'sound: on' }))
    expect(sound.enabled).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'sound: off' }))
    expect(sound.enabled).toBe(true)
  })

  it('nudges the first open line on a locked tap, for about 1.2 s', () => {
    vi.useFakeTimers()
    render(<PresentApp />)
    openNotebook()
    expect(line(LATE)).not.toHaveAttribute('data-nudge')
    act(() => emit({ type: 'locked.tapped', target: 'logbook.raise' }))
    expect(line(LATE)).toHaveAttribute('data-nudge')
    expect(line(TODAY)).not.toHaveAttribute('data-nudge')
    act(() => vi.advanceTimersByTime(1200))
    expect(line(LATE)).not.toHaveAttribute('data-nudge')
  })

  it('replays the wiggle when nudged again mid-wiggle', () => {
    vi.useFakeTimers()
    render(<PresentApp />)
    openNotebook()
    act(() => emit({ type: 'locked.tapped', target: 'logbook.raise' }))
    const first = line(LATE)!.querySelector('[data-nudge-underline]')
    act(() => vi.advanceTimersByTime(600))
    act(() => emit({ type: 'locked.tapped', target: 'logbook.raise' }))
    const second = line(LATE)!.querySelector('[data-nudge-underline]')
    expect(second).not.toBeNull()
    expect(second).not.toBe(first)
  })

  it('nudges after three dead taps in a row, not when a real tap breaks the run', () => {
    vi.useFakeTimers()
    render(<PresentApp />)
    openNotebook()
    const dead = () => emit({ type: 'ui.deadTap', screen: 'home', x: 10, y: 10 })
    act(() => {
      dead()
      dead()
      emit({ type: 'ui.tap', target: 'tab.hive', screen: 'home' })
      dead()
    })
    expect(line(LATE)).not.toHaveAttribute('data-nudge')
    act(() => {
      dead()
      dead()
    })
    expect(line(LATE)).toHaveAttribute('data-nudge')
  })
})

describe('useIdleReset', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    useStory.getState().init('present')
  })

  it('restarts after 90 s without activity, only on the ending page', () => {
    renderHook(() => useIdleReset())
    act(() => useStory.getState().begin())
    act(() => vi.advanceTimersByTime(90_000))
    expect(useStory.getState().phase).toBe('chapter')

    act(() => useStory.setState({ phase: 'ending' }))
    act(() => vi.advanceTimersByTime(89_999))
    expect(useStory.getState().phase).toBe('ending')
    act(() => vi.advanceTimersByTime(1))
    expect(useStory.getState().phase).toBe('cover')
  })

  it('waits again from the last pointer or key activity', () => {
    renderHook(() => useIdleReset())
    act(() => useStory.setState({ phase: 'ending' }))
    act(() => vi.advanceTimersByTime(60_000))
    fireEvent.pointerDown(window)
    act(() => vi.advanceTimersByTime(60_000))
    fireEvent.keyDown(window, { key: 'a' })
    act(() => vi.advanceTimersByTime(89_999))
    expect(useStory.getState().phase).toBe('ending')
    act(() => vi.advanceTimersByTime(1))
    expect(useStory.getState().phase).toBe('cover')
  })
})
