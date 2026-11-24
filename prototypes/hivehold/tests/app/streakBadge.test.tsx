import { StrictMode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { StreakBadge } from '@/app/components/StreakBadge'

const start = vi.fn()
// Real controls (motion subscribes to them) with start swapped for a spy.
vi.mock('motion/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('motion/react')>()
  return { ...actual, useAnimationControls: () => Object.assign(actual.useAnimationControls(), { start }) }
})

describe('StreakBadge', () => {
  it('pops only when the streak changes, even under StrictMode', () => {
    const { rerender } = render(<StreakBadge streak={6} />, { wrapper: StrictMode })
    rerender(<StreakBadge streak={6} />)
    expect(start).not.toHaveBeenCalled()
    rerender(<StreakBadge streak={7} />)
    expect(start).toHaveBeenCalledTimes(1)
  })
})
