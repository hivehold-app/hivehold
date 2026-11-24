import { AnimatePresence, motion } from 'motion/react'
import { useApp } from '../store'
import { QueenBubble } from './QueenBee'

// Shown briefly after any locked tap; the store clears lockedBubble itself.
export function LockedBubble() {
  const bubble = useApp((s) => s.lockedBubble)
  return (
    <AnimatePresence>
      {bubble && (
        <motion.div
          key={bubble.at}
          className="pointer-events-none absolute bottom-[104px] left-4 right-4 z-40"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
        >
          <QueenBubble line="This part of the hive is still being built." mood="neutral" />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
