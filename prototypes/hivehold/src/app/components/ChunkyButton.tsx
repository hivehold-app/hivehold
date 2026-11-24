import type { ReactNode } from 'react'
import { Tappable } from '../track'

const TONES = {
  honey: 'bg-honey',
  paper: 'bg-white',
}

// Duolingo-style: ink outline, hard offset shadow, presses down 3 px on tap.
// Wraps Tappable so every chunky button carries its tap id.
export function ChunkyButton({
  id,
  onTap,
  locked,
  tone = 'honey',
  className = '',
  children,
}: {
  id: string
  onTap?: () => void
  locked?: boolean
  tone?: keyof typeof TONES
  className?: string
  children: ReactNode
}) {
  return (
    <Tappable
      id={id}
      onTap={onTap}
      locked={locked}
      className={`rounded-2xl border-2 border-ink px-5 py-3 font-display text-[17px] font-semibold text-ink shadow-[0_3px_0_var(--color-ink)] transition-[translate,box-shadow] duration-75 active:translate-y-[3px] active:shadow-none ${TONES[tone]} ${className}`}
    >
      {children}
    </Tappable>
  )
}
