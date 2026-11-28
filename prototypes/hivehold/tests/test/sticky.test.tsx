import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { emit } from '@/events/bus'
import { useApp } from '@/app/store'
import { useStory } from '@/story/engine'
import { Notepad } from '@/shell/Notepad'
import { QUIZZES, RETRY_LINES } from '@/test/quizzes'
import { StickyQuiz } from '@/test/ui/StickyQuiz'
import { TestItem } from '@/test/ui/TestItem'

// Radix's radio group measures itself; jsdom has no ResizeObserver.
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)

describe('StickyQuiz', () => {
  it('gives neutral feedback on a miss, then peels off on the right answer', async () => {
    const user = userEvent.setup()
    const onAttempt = vi.fn()
    const onCorrect = vi.fn()
    const { container } = render(
      <StickyQuiz quiz={QUIZZES['late-whose']} onAttempt={onAttempt} onCorrect={onCorrect} />,
    )

    await user.click(screen.getByRole('radio', { name: 'Maya' }))
    await user.click(screen.getByRole('button', { name: "that's it" }))

    expect(onAttempt).toHaveBeenCalledWith('Maya', false)
    const note = await screen.findByTestId('retry-note')
    expect(RETRY_LINES).toContain(note.textContent)
    // Spec §5.5: handwriting is never smaller than 22 px.
    expect(note.className).toContain('text-[22px]')
    expect(screen.getByRole('radio', { name: 'Maya' })).toBeDisabled()
    expect(container.textContent?.toLowerCase()).not.toContain('wrong')
    expect(onCorrect).not.toHaveBeenCalled()

    await user.click(screen.getByRole('radio', { name: 'Sam' }))
    await user.click(screen.getByRole('button', { name: "that's it" }))

    expect(onAttempt).toHaveBeenLastCalledWith('Sam', true)
    await waitFor(() => expect(onCorrect).toHaveBeenCalledTimes(1))
  })

  it('ignores an empty short answer and accepts a typo', async () => {
    const user = userEvent.setup()
    const onAttempt = vi.fn()
    const onCorrect = vi.fn()
    render(<StickyQuiz quiz={QUIZZES['reminder-meaning']} onAttempt={onAttempt} onCorrect={onCorrect} />)

    const input = screen.getByRole('textbox')
    await user.type(input, '   {Enter}')
    expect(onAttempt).not.toHaveBeenCalled()

    await user.clear(input)
    await user.type(input, 'the dog{Enter}')
    expect(onAttempt).toHaveBeenLastCalledWith('the dog', false)
    expect(RETRY_LINES).toContain((await screen.findByTestId('retry-note')).textContent)

    await user.clear(input)
    await user.type(input, 'garbge{Enter}')
    expect(onAttempt).toHaveBeenLastCalledWith('garbge', true)
    await waitFor(() => expect(onCorrect).toHaveBeenCalledTimes(1))
  })
})

describe('TestItem', () => {
  beforeEach(() => {
    useApp.getState().reset()
    useStory.getState().init('test')
  })
  afterEach(() => useStory.getState().restart())

  it('opens the sticky on the first open quiz and moves on once it is crossed', async () => {
    const user = userEvent.setup()
    act(() => useStory.getState().begin())
    render(<Notepad renderItem={TestItem} />)

    expect(screen.getAllByTestId('quiz-marker')).toHaveLength(4)
    expect(screen.getAllByTestId('sticky')).toHaveLength(1)
    expect(screen.getByTestId('sticky')).toHaveTextContent('which household chore is overdue?')

    await user.type(screen.getByRole('textbox'), 'the bathroom{Enter}')
    await waitFor(() => expect(useStory.getState().crossed['c1-late']).toBe('done'))
    await waitFor(() => expect(screen.getByTestId('sticky')).toHaveTextContent('whose chore is overdue?'))

    await user.click(screen.getByRole('radio', { name: 'Sam' }))
    await user.click(screen.getByRole('button', { name: "that's it" }))
    await waitFor(() => expect(useStory.getState().crossed['c1-whose']).toBe('done'))
    await waitFor(() => expect(screen.getByTestId('sticky')).toHaveTextContent('which of your chores is due today?'))
  })

  it('keeps the sticky off a hidden quiz', () => {
    act(() => useStory.getState().jumpTo(1))
    render(<Notepad renderItem={TestItem} />)
    // Until the reminder shows, its quiz stays off the page.
    expect(screen.queryByTestId('quiz-marker')).toBeNull()
    act(() => emit({ type: 'notification.shown', id: 'trash' }))
    expect(screen.getAllByTestId('quiz-marker')).toHaveLength(1)
    expect(screen.getByTestId('sticky')).toHaveTextContent('what chore does the notification want you to do?')
  })
})
