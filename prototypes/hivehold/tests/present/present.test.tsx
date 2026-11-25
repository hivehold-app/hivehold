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

const LATE = "what's running late, and whose is it?"
const TODAY = "what's on your plate today?"
const line = (text: string) => screen.getByText(text).closest('[data-note-line]')
const openNotebook = () => fireEvent.click(screen.getByRole('button', { name: 'open the notebook' }))

beforeEach(() => {
  useApp.getState().reset()
})

afterEach(() => {
  useStory.getState().restart()
  sound.setEnabled(false)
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
    const hint = "Open the chore that's marked late to see whose it is."
    expect(screen.queryByText(hint)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'stuck?' }))
    expect(screen.getByText(hint)).toBeInTheDocument()
  })

  it('moves the hint on to the next open item once one is crossed', () => {
    render(<PresentApp />)
    openNotebook()
    fireEvent.click(screen.getByRole('button', { name: 'stuck?' }))
    act(() => emit({ type: 'screen.opened', screen: 'chore', via: 'push', choreId: 'bathroom' }))
    expect(screen.getByText("Your own chores sit at the top — open tonight's one.")).toBeInTheDocument()
  })

  it('"start over" resets the story to the cover', () => {
    render(<PresentApp />)
    openNotebook()
    fireEvent.click(screen.getByRole('button', { name: 'start over' }))
    expect(useStory.getState().phase).toBe('cover')
  })

  it('toggles sound, off by default', () => {
    render(<PresentApp />)
    fireEvent.click(screen.getByRole('button', { name: 'sound: off' }))
    expect(sound.enabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'sound: on' }))
    expect(sound.enabled).toBe(false)
  })

  it('nudges the first open line on a locked tap, for about 1.2 s', () => {
    vi.useFakeTimers()
    render(<PresentApp />)
    openNotebook()
    expect(line(LATE)).not.toHaveAttribute('data-nudge')
    act(() => emit({ type: 'locked.tapped', target: 'ledger.raise' }))
    expect(line(LATE)).toHaveAttribute('data-nudge')
    expect(line(TODAY)).not.toHaveAttribute('data-nudge')
    act(() => vi.advanceTimersByTime(1200))
    expect(line(LATE)).not.toHaveAttribute('data-nudge')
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
