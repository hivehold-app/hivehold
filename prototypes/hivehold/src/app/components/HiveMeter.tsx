import { type ReactNode, useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { healthBand, HEALTH_MAX } from '../rules'
import { later } from '../timers'
import { Tappable } from '../track'
import { roundedHexPath } from './HexAvatar'
import { QueenBubble } from './QueenBee'

const R = 15
const W = R * Math.sqrt(3)
// A seven-cell flower, listed bottom-up so honey pours from the bottom.
const CELLS: [number, number][] = [
  [50 - W / 2, 50 + 1.5 * R],
  [50 + W / 2, 50 + 1.5 * R],
  [50 - W, 50],
  [50, 50],
  [50 + W, 50],
  [50 - W / 2, 50 - 1.5 * R],
  [50 + W / 2, 50 - 1.5 * R],
]

const EXPLAINER = "This is the hive's health. Chores done on time fill it up."
const EXPLAINER_MS = 4000

function Honeycomb({ health }: { health: number }) {
  const clip = useId()
  const filled = (Math.max(0, Math.min(HEALTH_MAX, health)) / HEALTH_MAX) * CELLS.length
  return (
    <svg width="84" height="84" viewBox="0 0 100 100" aria-hidden="true" className="shrink-0">
      {CELLS.map(([cx, cy], i) => {
        const path = roundedHexPath(cx, cy, R - 1.5, 0.22)
        const fraction = Math.max(0, Math.min(1, filled - i))
        return (
          <g key={i}>
            <clipPath id={`${clip}-${i}`}>
              <path d={path} />
            </clipPath>
            <path d={path} className="fill-paper" />
            {/* The clip sits on a group so it stays put while the honey scales up. */}
            <g clipPath={`url(#${clip}-${i})`}>
              <motion.rect
                x={cx - R}
                y={cy - R}
                width={R * 2}
                height={R * 2}
                className="fill-honey"
                style={{ originY: 1 }}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: fraction }}
                transition={{ duration: 0.5, delay: i * 0.08, ease: 'easeOut' }}
              />
            </g>
            <path d={path} fill="none" className="stroke-ink" strokeWidth="2.5" strokeLinejoin="round" />
          </g>
        )
      })}
    </svg>
  )
}

// The bear's only appearance: a doodled paw at the meter's edge when the hive is low.
function BearPaw() {
  return (
    <svg data-testid="bear-paw" width="30" height="30" viewBox="0 0 30 30" aria-hidden="true" className="absolute -right-2 -top-3 rotate-12">
      <g className="fill-graphite" fillOpacity="0.75">
        <ellipse cx="15" cy="20" rx="7" ry="6" />
        <circle cx="6" cy="11" r="3" />
        <circle cx="12" cy="6.5" r="3" />
        <circle cx="18.5" cy="6.5" r="3" />
        <circle cx="24" cy="11" r="3" />
      </g>
    </svg>
  )
}

// `footer` renders inside the card, below the meter and outside its tap target.
export function HiveMeter({
  health,
  start,
  id,
  footer,
}: {
  health: number
  start: number
  id: 'home.meter' | 'hive.meter'
  footer?: ReactNode
}) {
  const [explaining, setExplaining] = useState(false)
  const cancel = useRef<(() => void) | null>(null)
  useEffect(() => () => cancel.current?.(), [])

  const toggleExplainer = () => {
    cancel.current?.()
    cancel.current = null
    if (explaining) {
      setExplaining(false)
      return
    }
    setExplaining(true)
    cancel.current = later(EXPLAINER_MS, () => {
      cancel.current = null
      setExplaining(false)
    })
  }

  const delta = Math.round(health - start)
  return (
    <div className="relative rounded-3xl border-2 border-ink bg-white shadow-[0_3px_0_var(--color-ink)]">
      <Tappable
        id={id}
        onTap={toggleExplainer}
        className="relative flex w-full cursor-pointer items-center gap-4 rounded-3xl p-3 pr-4 text-left"
      >
        <Honeycomb health={health} />
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <span className="font-display text-[34px] font-semibold leading-none text-ink">{Math.round(health)}%</span>
          <span className="font-display text-[17px] font-medium text-ink">{healthBand(health)}</span>
          {delta !== 0 && (
            <span
              className={`whitespace-nowrap rounded-full px-2.5 py-0.5 font-body text-[13px] font-bold text-white ${delta > 0 ? 'bg-done' : 'bg-late'}`}
            >
              {`${delta > 0 ? '▲' : '▼'} ${Math.abs(delta)} since Wed morning`}
            </span>
          )}
        </div>
        {health < 40 && <BearPaw />}
      </Tappable>
      {footer}
      <AnimatePresence>
        {explaining && (
          <motion.div
            className="absolute left-2 right-2 top-full z-30 mt-2"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <QueenBubble line={EXPLAINER} mood="cheerful" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
