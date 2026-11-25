import { useEffect, useState } from 'react'
import { subscribe } from '@/events/bus'

export const NUDGE_MS = 1200
const DEAD_TAPS = 3

// Present mode has no route data, so "off-path" means a tap on a locked control
// or three dead taps with no real tap between them. Returns 0, or the count of
// the nudge now wiggling the notepad's first open line (a new count replays it).
export function useNudge(): number {
  const [nudge, setNudge] = useState(0)

  useEffect(() => {
    let deadTaps = 0
    let count = 0
    let timer: ReturnType<typeof setTimeout> | null = null
    const nudge = () => {
      if (timer) clearTimeout(timer)
      setNudge(++count)
      timer = setTimeout(() => {
        timer = null
        setNudge(0)
      }, NUDGE_MS)
    }
    const unsubscribe = subscribe((e) => {
      if (e.type === 'ui.tap') deadTaps = 0
      else if (e.type === 'locked.tapped') nudge()
      else if (e.type === 'ui.deadTap' && ++deadTaps >= DEAD_TAPS) {
        deadTaps = 0
        nudge()
      }
    })
    return () => {
      unsubscribe()
      if (timer) clearTimeout(timer)
    }
  }, [])

  return nudge
}
