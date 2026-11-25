import { useEffect } from 'react'
import { useStory } from '@/story/engine'

const ACTIVITY = ['pointerdown', 'pointermove', 'keydown'] as const

// Booth reset: left on the ending page with no pointer or key activity for
// `ms`, the story starts over from the cover.
export function useIdleReset(ms = 90_000): void {
  const ending = useStory((s) => s.phase === 'ending')

  useEffect(() => {
    if (!ending) return
    const restart = () => useStory.getState().restart()
    let timer = setTimeout(restart, ms)
    const wake = () => {
      clearTimeout(timer)
      timer = setTimeout(restart, ms)
    }
    for (const type of ACTIVITY) window.addEventListener(type, wake)
    return () => {
      clearTimeout(timer)
      for (const type of ACTIVITY) window.removeEventListener(type, wake)
    }
  }, [ending, ms])
}
