import { useEffect, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { FLIP_MS } from '@/story/engine'
import { sound } from './sound'

// The current page curls up and over the top binding while `flipping`,
// uncovering the next sheet underneath. Under reduced motion MotionConfig
// drops the rotation and keeps the opacity, which leaves a crossfade.
// A new page (new key from the parent) fades in once the flip is done.
export function PageFlip({ flipping, children }: { flipping: boolean; children: ReactNode }) {
  useEffect(() => {
    if (flipping) sound.page()
  }, [flipping])

  return (
    <motion.div
      className="relative"
      style={{ transformOrigin: 'top center', backfaceVisibility: 'hidden' }}
      initial={{ opacity: 0 }}
      animate={flipping ? { rotateX: [0, 160], opacity: [1, 1, 0] } : { rotateX: 0, opacity: 1 }}
      transition={flipping ? { duration: FLIP_MS / 1000, ease: [0.45, 0, 0.55, 1] } : { duration: 0.3 }}
    >
      {children}
    </motion.div>
  )
}
