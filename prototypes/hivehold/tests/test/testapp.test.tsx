import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useApp } from '@/app/store'
import { useStory } from '@/story/engine'
import { markExported, saveSnapshot } from '@/test/persist'
import { useSession } from '@/test/session'
import { TestApp } from '@/test/TestApp'
import { Setup } from '@/test/ui/Setup'

// canvas-confetti needs a real canvas.
vi.mock('@/app/celebrate', () => ({ hexConfetti: vi.fn() }))

// Radix's radio group measures itself; jsdom has no ResizeObserver.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)

const META = { participantId: 'P03', facilitator: 'Ana', noteTaker: 'Ben', device: 'Study laptop', soundOn: false }
const toggleStrip = () => fireEvent.keyDown(window, { key: 'H', code: 'KeyH', ctrlKey: true, shiftKey: true })

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  useApp.getState().reset()
  useStory.getState().init('test')
  useSession.getState().resetAll()
})

afterEach(() => {
  useStory.getState().restart()
  useSession.getState().resetAll()
})

describe('Setup', () => {
  it('rejects a malformed participant ID', async () => {
    const user = userEvent.setup()
    render(<Setup />)
    await user.type(screen.getByLabelText('Participant ID'), 'p3')
    await user.click(screen.getByRole('button', { name: 'Start session' }))
    expect(screen.getByText('Use a capital P and two digits, like P03.')).toBeInTheDocument()
    expect(useSession.getState().phase).toBe('setup')
  })

  it('warns when the ID was already exported on this browser, and starts with the device prefilled', async () => {
    const user = userEvent.setup()
    markExported('P03')
    render(<Setup />)
    expect(screen.getByLabelText('Device')).toHaveValue('Study laptop')
    await user.type(screen.getByLabelText('Participant ID'), 'P03')
    expect(screen.getByText('P03 was already exported on this browser')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Start session' }))
    expect(useSession.getState()).toMatchObject({ phase: 'story', meta: { participantId: 'P03', device: 'Study laptop' } })
  })

  it('offers to resume an unfinished session', () => {
    useSession.getState().start(META)
    saveSnapshot()
    useSession.getState().resetAll()
    render(<Setup />)
    expect(screen.getByText('Resume P03?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }))
    expect(useSession.getState()).toMatchObject({ phase: 'story', meta: META })
  })
})

describe('TestApp', () => {
  const startAs = async (id: string) => {
    const user = userEvent.setup()
    render(<TestApp />)
    await user.type(screen.getByLabelText('Participant ID'), id)
    await user.click(screen.getByRole('button', { name: 'Start session' }))
    return user
  }

  it('marks the page as the Test layer', () => {
    render(<TestApp />)
    expect(document.body.dataset.layer).toBe('__HIVEHOLD_TEST_LAYER__')
    expect(useStory.getState().mode).toBe('test')
  })

  it('Ctrl+Shift+H toggles the facilitator strip and Esc closes it', async () => {
    await startAs('P99')
    expect(screen.queryByRole('region', { name: 'Facilitator strip' })).toBeNull()
    toggleStrip()
    expect(screen.getByRole('region', { name: 'Facilitator strip' })).toBeInTheDocument()
    toggleStrip()
    expect(screen.queryByRole('region', { name: 'Facilitator strip' })).toBeNull()
    toggleStrip()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('region', { name: 'Facilitator strip' })).toBeNull()
  })

  it('records sticky answers in the session', async () => {
    const user = await startAs('P99')
    await user.click(screen.getByRole('button', { name: 'open the notebook' }))
    await user.click(screen.getByRole('radio', { name: 'Maya · trash' }))
    await user.click(screen.getByRole('button', { name: "that's it" }))
    await user.click(screen.getByRole('radio', { name: 'Sam · bathroom' }))
    await user.click(screen.getByRole('button', { name: "that's it" }))
    expect(useSession.getState().attempts.map((a) => [a.quizId, a.answer, a.correct])).toEqual([
      ['late-whose', 'Maya · trash', false],
      ['late-whose', 'Sam · bathroom', true],
    ])
    await waitFor(() => expect(useStory.getState().crossed['c1-late']).toBe('done'))
  })
})
