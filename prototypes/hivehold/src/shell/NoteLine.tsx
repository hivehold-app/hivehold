import type { ReactNode } from 'react'
import { Scribble } from './Scribble'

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

// One handwritten line on the notepad; crossed lines get a scribble over the text.
export function NoteLine({ text, crossed, marker }: { text: string; crossed?: 'done' | 'skipped'; marker?: ReactNode }) {
  return (
    <div data-note-line data-crossed={crossed} className="flex items-start gap-2 font-hand text-[24px] leading-[34px] text-ink">
      {marker ?? <HexBullet />}
      <span className={`relative ${crossed ? 'text-ink/60' : ''}`}>
        {text}
        {crossed && <Scribble how={crossed} />}
      </span>
    </div>
  )
}
