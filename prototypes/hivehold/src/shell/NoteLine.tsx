import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { Scribble } from './Scribble'

export const LINE_HEIGHT = 34 // px, the notepad's rule spacing
const STAGGER = 0.3 // s between the strikes of a wrapped item

// A small pencil hexagon, the default bullet.
function HexBullet() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="mt-[9px] h-4 w-4 shrink-0 text-graphite/70">
      <path
        d="M10 2 L17 6 L17 14 L10 18 L3 14 L3 6 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
    </svg>
  )
}

// Width of each wrapped line of the text. Uses offset metrics, which ignore the
// notepad's tilt: line count from the box height, the last line's length from
// a marker at the end of the text.
function measureLines(box: HTMLElement, end: HTMLElement): number[] {
  const count = Math.max(1, Math.round(box.offsetHeight / LINE_HEIGHT))
  const full = box.offsetWidth
  const last = end.offsetLeft > 0 ? end.offsetLeft : full
  return Array.from({ length: count }, (_, i) => (i === count - 1 ? last : full))
}

const sameLines = (a: number[], b: number[]) => a.length === b.length && a.every((w, i) => w === b[i])

// A faint wavy pencil underline that wiggles under the text for ~1.2 s.
function NudgeUnderline() {
  return (
    <motion.svg
      aria-hidden
      data-nudge-underline
      viewBox="0 0 100 6"
      preserveAspectRatio="none"
      className="pointer-events-none absolute -bottom-[2px] left-0 h-[6px] w-full text-graphite/50"
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 1, 0], x: [0, -3, 3, -2, 2, 0] }}
      transition={{ duration: 1.2 }}
    >
      <path
        d="M0 3 Q6 0 12 3 T24 3 T36 3 T48 3 T60 3 T72 3 T84 3 T96 3 T108 3"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </motion.svg>
  )
}

// One handwritten line on the notepad; crossed lines get a scribble through
// every wrapped line of the text. A positive `nudge` draws a wiggling
// underline; each new count replays it.
export function NoteLine({
  text,
  crossed,
  marker,
  nudge,
}: {
  text: string
  crossed?: 'done' | 'skipped'
  marker?: ReactNode
  nudge?: number
}) {
  const box = useRef<HTMLSpanElement>(null)
  const end = useRef<HTMLSpanElement>(null)
  const [lines, setLines] = useState<number[]>([])

  useLayoutEffect(() => {
    if (!crossed || !box.current || !end.current) return
    const el = box.current
    const marker = end.current
    // Re-measured when the width changes or the handwriting font arrives.
    const update = () => {
      const next = measureLines(el, marker)
      setLines((prev) => (sameLines(prev, next) ? prev : next))
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [crossed])

  return (
    <div
      data-note-line
      data-crossed={crossed}
      data-nudge={nudge ? '' : undefined}
      className="flex items-start gap-2 font-hand text-[24px] leading-[34px] text-ink">
      {marker ?? <HexBullet />}
      <span ref={box} className={`relative ${crossed ? 'text-ink/60' : ''}`}>
        {text}
        <span ref={end} />
        {!!nudge && <NudgeUnderline key={nudge} />}
        {crossed &&
          lines.map((width, i) => (
            <Scribble
              key={i}
              how={crossed}
              top={i * LINE_HEIGHT}
              width={width}
              lineHeight={LINE_HEIGHT}
              delay={i * STAGGER}
            />
          ))}
      </span>
    </div>
  )
}
