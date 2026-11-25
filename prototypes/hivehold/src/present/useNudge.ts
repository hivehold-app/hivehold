import { useEffect, useState } from 'react'
import { subscribe } from '@/events/bus'

export const NUDGE_MS = 1200
const DEAD_TAPS = 3

// Present mode has no route data, so "off-path" means a tap on a locked control
// or three dead taps with no real tap between them. Returns whether the
// notepad's first open line should wiggle right now.
export function useNudge(): boolean {
  const [nudging, setNudging] = useState(false)

  useEffect(() => {
    let deadTaps = 0
    let timer: ReturnType<typeof setTimeout> | null = null
    const nudge = () => {
      if (timer) clearTimeout(timer)
      setNudging(true)
      timer = setTimeout(() => {
        timer = null
        setNudging(false)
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

  return nudging
}
