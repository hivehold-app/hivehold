import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { sound } from './sound'

// Hand-drawn strike-throughs in a 300 × 24 box, stretched to the line's width.
const ZIGZAGS = [
  'M2 14 C40 9 70 17 104 12 S170 8 204 14 S262 17 298 11',
  'M3 10 L28 16 L56 9 L86 15 L118 8 L150 16 L182 9 L214 15 L246 9 L276 15 L297 11',
  'M2 12 C30 6 52 18 84 11 C120 4 140 19 178 12 C210 7 236 17 262 12 C278 9 290 13 298 12',
]
const SKIP = 'M2 12 C80 10 180 14 298 11'
const DRAW = { duration: 0.45, ease: 'easeInOut' } as const

// Crosses a note line out, left to right. Done lines get a graphite zigzag;
// skipped lines a lighter dashed stroke (dashes and pathLength both use the
// stroke dash array, so the dashed one is revealed with a clip instead).
export function Scribble({ how }: { how: 'done' | 'skipped' }) {
  const [path] = useState(() => ZIGZAGS[Math.floor(Math.random() * ZIGZAGS.length)])

  useEffect(() => sound.scribble(), [])

  return (
    <svg
      aria-hidden
      viewBox="0 0 300 24"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-[-4px] top-1/2 h-[24px] w-[calc(100%+8px)] -translate-y-1/2 overflow-visible text-graphite"
    >
      {how === 'done' ? (
        <motion.path
          d={path}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={DRAW}
        />
      ) : (
        <motion.path
          d={SKIP}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.5}
          strokeWidth={2}
          strokeDasharray="7 6"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={{ clipPath: 'inset(0 100% 0 0)' }}
          animate={{ clipPath: 'inset(0 0% 0 0)' }}
          transition={DRAW}
        />
      )}
    </svg>
  )
}
