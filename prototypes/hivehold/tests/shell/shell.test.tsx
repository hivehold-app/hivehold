import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { emit } from '@/events/bus'
import { useApp } from '@/app/store'
import { useStory } from '@/story/engine'
import { Shell } from '@/shell/Shell'
import { sound } from '@/shell/sound'

// canvas-confetti needs a real canvas.
vi.mock('@/app/celebrate', () => ({ hexConfetti: vi.fn() }))

const CH1 = [
  'which household chore is overdue?',
  'whose chore is overdue?',
  'which of your chores is due today?',
  "how's the house doing overall?",
]
const line = (text: string) => screen.getByText(text).closest('[data-note-line]')
const openNotebook = () => userEvent.click(screen.getByRole('button', { name: 'open the notebook' }))

beforeEach(() => {
  useApp.getState().reset()
  useStory.getState().init('present')
})

afterEach(() => {
  useStory.getState().restart()
  sound.setEnabled(true)
})

describe('Shell', () => {
  it('opens the notebook from the cover onto chapter 1', async () => {
    render(<Shell />)
    expect(screen.getByText("You're Maya. Four bees, one hive.")).toBeInTheDocument()
    await openNotebook()
    expect(screen.getByText('Wednesday, 8:15 am')).toBeInTheDocument()
    expect(CH1.map(line).every(Boolean)).toBe(true)
    expect(document.querySelectorAll('[data-note-line]')).toHaveLength(4)
  })

  it("crosses chapter 1's lines as their present-mode events arrive", async () => {
    render(<Shell />)
    await openNotebook()
    expect(line(CH1[0])).not.toHaveAttribute('data-crossed')
    act(() => {
      emit({ type: 'screen.opened', screen: 'chore', via: 'push', choreId: 'bathroom' })
      emit({ type: 'screen.opened', screen: 'hive', via: 'tab' })
      emit({ type: 'screen.opened', screen: 'chore', via: 'push', choreId: 'trash' })
      emit({ type: 'ui.tap', target: 'home.meter', screen: 'home' })
    })
    for (const text of CH1) expect(line(text)).toHaveAttribute('data-crossed', 'done')
  })

  it('strikes through every wrapped line of a crossed item', async () => {
    // jsdom has no layout: pretend each note wraps onto two 34 px lines.
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(68)
    const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(240)
    try {
      render(<Shell />)
      await openNotebook()
      act(() => emit({ type: 'screen.opened', screen: 'chore', via: 'push', choreId: 'bathroom' }))
      const strikes = [...line(CH1[0])!.querySelectorAll<SVGElement>('[data-scribble]')]
      expect(strikes.map((s) => s.style.top)).toEqual(['5px', '39px'])
      expect(line(CH1[1])!.querySelector('[data-scribble]')).toBeNull()
    } finally {
      height.mockRestore()
      width.mockRestore()
    }
  })

  it('uses a custom item renderer when one is passed', async () => {
    render(<Shell renderItem={(item, s) => <p data-testid="custom">{`${item.id}:${s.crossed ?? 'open'}`}</p>} />)
    await openNotebook()
    expect(screen.getAllByTestId('custom').map((el) => el.textContent)).toEqual([
      'c1-late:open',
      'c1-whose:open',
      'c1-today:open',
      'c1-overall:open',
    ])
    expect(document.querySelector('[data-note-line]')).toBeNull()
  })
})

describe('sound', () => {
  it('is on by default and never throws without Web Audio', () => {
    expect(sound.enabled).toBe(true)
    sound.setEnabled(false)
    expect(sound.enabled).toBe(false)
    sound.setEnabled(true)
    expect(() => {
      sound.bzzz()
      sound.scribble()
      sound.page()
    }).not.toThrow()
  })
})
