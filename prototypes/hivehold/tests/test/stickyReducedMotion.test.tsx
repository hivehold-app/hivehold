import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MotionConfig } from 'motion/react'
import { QUIZZES } from '@/test/quizzes'
import { StickyQuiz } from '@/test/ui/StickyQuiz'

// The OS asks for reduced motion; motion reads it once, so this file stands alone.
vi.stubGlobal('matchMedia', (query: string) => ({
  matches: query.includes('prefers-reduced-motion'),
  media: query,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => false,
}))
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)

describe('StickyQuiz under reduced motion', () => {
  it('still crosses the line once the right answer is in', async () => {
    const user = userEvent.setup()
    const onCorrect = vi.fn()
    render(
      <MotionConfig reducedMotion="user">
        <StickyQuiz quiz={QUIZZES['late-whose']} onAttempt={() => {}} onCorrect={onCorrect} />
      </MotionConfig>,
    )
    await user.click(screen.getByRole('radio', { name: 'Sam · bathroom' }))
    await user.click(screen.getByRole('button', { name: "that's it" }))
    await waitFor(() => expect(onCorrect).toHaveBeenCalledTimes(1))
  })
})
