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
const HEIGHT = 24

// Crosses one line of handwriting out, left to right, centred on a line box
// `lineHeight` tall at `top`. Done lines get a graphite zigzag; skipped lines a
// lighter dashed stroke (dashes and pathLength both use the stroke dash array,
// so the dashed one is revealed with a clip instead). The first line of an
// item (delay 0) makes the pencil sound for the whole item.
export function Scribble({
  how,
  top,
  width,
  lineHeight,
  delay = 0,
}: {
  how: 'done' | 'skipped'
  top: number
  width: number
  lineHeight: number
  delay?: number
}) {
  const [path] = useState(() => ZIGZAGS[Math.floor(Math.random() * ZIGZAGS.length)])
  const draw = { duration: 0.45, ease: 'easeInOut', delay } as const

  useEffect(() => {
    if (delay === 0) sound.scribble()
  }, [delay])

  return (
    <svg
      aria-hidden
      data-scribble
      viewBox="0 0 300 24"
      preserveAspectRatio="none"
      className="pointer-events-none absolute left-[-4px] overflow-visible text-graphite"
      style={{ top: top + (lineHeight - HEIGHT) / 2, width: width + 8, height: HEIGHT }}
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
          transition={draw}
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
          transition={draw}
        />
      )}
    </svg>
  )
}
