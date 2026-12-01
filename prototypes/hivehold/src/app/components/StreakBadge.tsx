import { useEffect, useRef } from 'react'
import { motion, useAnimationControls } from 'motion/react'
import { Flame } from '@phosphor-icons/react'

// Flame + number; the number pops whenever the streak changes (not on mount).
export function StreakBadge({ streak, large = false }: { streak: number; large?: boolean }) {
  const controls = useAnimationControls()
  // Compare with the last value, not a first-run flag: StrictMode runs effects twice.
  const prev = useRef(streak)
  useEffect(() => {
    if (prev.current === streak) return
    prev.current = streak
    void controls.start({ scale: [1, 1.4, 1], transition: { duration: 0.35 } })
  }, [streak, controls])

  return (
    <span className={`inline-flex items-center gap-0.5 font-display ${large ? 'text-[20px]' : 'text-[17px]'} font-semibold text-ink`} aria-label={`${streak} day streak`}>
      <Flame weight="fill" size={large ? 24 : 20} className="text-amber" aria-hidden="true" />
      <motion.span className="inline-block" animate={controls}>
        {streak}
      </motion.span>
    </span>
  )
}
