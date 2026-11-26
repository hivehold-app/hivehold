import { useId } from 'react'
import { motion } from 'motion/react'
import type { QueenMood } from '../types'
import { roundedHexPath } from './HexAvatar'

const BODY = roundedHexPath(50, 62, 34, 0.28)

// Only the eyes, brows and mouth change with mood.
function Face({ mood }: { mood: QueenMood }) {
  const ink = { className: 'stroke-ink', strokeWidth: 3, strokeLinecap: 'round' as const, fill: 'none' }
  const dots = (
    <>
      <circle cx="40" cy="54" r="3.6" className="fill-ink" />
      <circle cx="60" cy="54" r="3.6" className="fill-ink" />
    </>
  )
  switch (mood) {
    case 'cheerful':
      return (
        <>
          {dots}
          <path d="M42 63 Q50 70 58 63" {...ink} />
        </>
      )
    case 'proud':
      return (
        <>
          <path d="M35 55 Q40 49 45 55 M55 55 Q60 49 65 55" {...ink} />
          <path d="M41 62 Q50 72 59 62" {...ink} />
        </>
      )
    case 'concerned':
      return (
        <>
          <path d="M35 46 L44 49 M65 46 L56 49" {...ink} />
          {dots}
          <path d="M44 66 Q50 62 56 66" {...ink} />
        </>
      )
    case 'sleepy':
      return (
        <>
          <path d="M36 55 L44 55 M56 55 L64 55" {...ink} />
          <path d="M46 65 L54 65" {...ink} />
        </>
      )
    default:
      return (
        <>
          {dots}
          <path d="M45 64 L55 64" {...ink} />
        </>
      )
  }
}

// The app's character: a plump honey hexagon with two ink bands, a crown and
// translucent wings. No legs, stinger or realistic texture.
export function QueenBee({ mood, size = 64 }: { mood: QueenMood; size?: number }) {
  const clip = useId()
  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label="Queen Bee"
      className="shrink-0 overflow-visible"
      animate={{ y: [0, -3, 0] }}
      transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
    >
      <defs>
        <clipPath id={clip}>
          <path d={BODY} />
        </clipPath>
      </defs>
      <ellipse cx="24" cy="38" rx="16" ry="11" transform="rotate(-28 24 38)" fill="white" fillOpacity="0.7" className="stroke-ink" strokeWidth="2.5" />
      <ellipse cx="76" cy="38" rx="16" ry="11" transform="rotate(28 76 38)" fill="white" fillOpacity="0.7" className="stroke-ink" strokeWidth="2.5" />
      <path d={BODY} className="fill-honey" />
      <g clipPath={`url(#${clip})`} className="fill-ink">
        <rect x="0" y="73" width="100" height="6" rx="3" />
        <rect x="0" y="84" width="100" height="6" rx="3" />
      </g>
      <path d={BODY} fill="none" className="stroke-ink" strokeWidth="3" strokeLinejoin="round" />
      <ellipse cx="68" cy="61" rx="5" ry="3.2" fill="#F2705B" fillOpacity="0.55" />
      <Face mood={mood} />
      <path
        d="M38 30 L36 16 L44 23 L50 12 L56 23 L64 16 L62 30 Z"
        className="fill-amber stroke-ink"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </motion.svg>
  )
}

// The Queen with a short line in a speech bubble, for explainers and locked taps.
export function QueenBubble({ line, mood = 'neutral' }: { line: string; mood?: QueenMood }) {
  return (
    <div className="flex items-end gap-2">
      <QueenBee mood={mood} size={40} />
      <p className="rounded-2xl rounded-bl-sm border-2 border-ink bg-white px-3 py-2 font-body text-[15px] font-semibold leading-snug text-ink shadow-[0_3px_0_var(--color-ink)]">
        {line}
      </p>
    </div>
  )
}
