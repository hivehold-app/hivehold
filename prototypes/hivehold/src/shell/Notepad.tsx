import type { CSSProperties, ReactNode } from 'react'
import { motion } from 'motion/react'
import { chapterAt, isBlocked, useStory, visibleItems } from '@/story/engine'
import type { Item } from '@/story/types'
import { CoverPage } from './CoverPage'
import { LINE_HEIGHT } from './NoteLine'
import { EndingPage } from './EndingPage'
import { PageFlip } from './PageFlip'

export type ItemRenderer = (item: Item, state: { crossed?: 'done' | 'skipped'; blocked: boolean }) => ReactNode

const RULE = LINE_HEIGHT // px between ruled lines; every line of text on a page uses it
const CONTENT_TOP = 50 // px; the first line box starts here and rests on the first rule

// A ragged top edge, as if the page above was torn off.
const TORN_PATH = (() => {
  let d = 'M0 12 L0 6'
  for (let x = 6, i = 0; x < 300; x += 6, i++) d += ` L${x} ${[3, 7, 4, 8, 2, 6, 5][i % 7]}`
  return `${d} L300 5 L300 12 Z`
})()
const TORN = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 12" preserveAspectRatio="none"><path d="${TORN_PATH}"/></svg>`,
)}")`

const SHEET: CSSProperties = {
  // Red margin line, then faint blue-grey rules along the bottom of each line
  // box, starting at the content top (none above it).
  backgroundImage: `linear-gradient(90deg, transparent 42px, rgba(200,68,47,0.45) 42px, rgba(200,68,47,0.45) 44px, transparent 44px),
    repeating-linear-gradient(180deg, transparent 0, transparent ${RULE - 1}px, rgba(120,142,168,0.32) ${RULE - 1}px, rgba(120,142,168,0.32) ${RULE}px)`,
  backgroundPosition: `0 0, 0 ${CONTENT_TOP}px`,
  backgroundRepeat: 'repeat, no-repeat',
  maskImage: `${TORN}, linear-gradient(#000, #000)`,
  maskSize: '100% 12px, 100% calc(100% - 11px)',
  maskPosition: 'top, bottom',
  maskRepeat: 'no-repeat',
}

function Sheet({ children }: { children?: ReactNode }) {
  return (
    <div className="h-full" style={{ filter: 'drop-shadow(0 10px 14px rgba(31,26,20,0.18))' }}>
      <div className="h-full min-h-[440px] bg-paper pb-8 pl-[56px] pr-5" style={{ ...SHEET, paddingTop: CONTENT_TOP }}>
        {children}
      </div>
    </div>
  )
}

// Decorative pencil along the bottom edge; it lifts a little each time a line is crossed.
function Pencil({ lifts }: { lifts: number }) {
  return (
    <motion.div
      key={lifts}
      aria-hidden
      className="pointer-events-none absolute -bottom-5 left-8 w-[78%]"
      initial={{ rotate: 3 }}
      animate={lifts > 0 ? { y: [0, -10, -10, 0], rotate: [3, 0, 0, 3] } : undefined}
      transition={{ duration: 0.75, times: [0, 0.15, 0.75, 1] }}
    >
      <svg viewBox="0 0 280 18" className="h-auto w-full drop-shadow-[0_4px_3px_rgba(31,26,20,0.25)]">
        <rect x="0" y="2" width="18" height="14" rx="4" className="fill-redpencil/70" />
        <rect x="16" y="2" width="14" height="14" className="fill-graphite/40" />
        <rect x="30" y="2" width="214" height="14" className="fill-honey" />
        <rect x="30" y="7" width="214" height="2" className="fill-amber/50" />
        <path d="M244 2 L272 9 L244 16 Z" className="fill-amber/30" />
        <path d="M264 7 L280 9 L264 11 Z" className="fill-graphite" />
      </svg>
    </motion.div>
  )
}

function ChapterPage({ renderItem }: { renderItem: ItemRenderer }) {
  const s = useStory()
  const chapter = chapterAt(s.index)
  return (
    <>
      <h2 className="font-hand text-[32px] leading-[34px] text-ink">{chapter?.title}</h2>
      <p className="mb-[34px] font-hand text-[22px] leading-[34px] text-graphite">{chapter?.situation}</p>
      {visibleItems(s).map((item) => {
        const line = renderItem(item, { crossed: s.crossed[item.id], blocked: isBlocked(item, s) })
        // Items that appear mid-chapter write themselves in, left to right.
        return s.revealed[item.id] ? (
          <motion.div
            key={item.id}
            initial={{ clipPath: 'inset(0 100% 0 0)' }}
            animate={{ clipPath: 'inset(0 0% 0 0)' }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            {line}
          </motion.div>
        ) : (
          <div key={item.id}>{line}</div>
        )
      })}
    </>
  )
}

// The notepad: a stack of ruled sheets showing the cover, the current chapter or the ending.
export function Notepad({ renderItem, ending }: { renderItem: ItemRenderer; ending?: ReactNode }) {
  const phase = useStory((s) => s.phase)
  const index = useStory((s) => s.index)
  const lifts = useStory((s) => Object.keys(s.crossed).length)
  const page = phase === 'cover' ? 'cover' : phase === 'ending' ? 'ending' : `ch-${index}`

  return (
    <div className="relative [perspective:1400px] min-[800px]:-rotate-2">
      {/* The next sheet, uncovered when the current one flips away. */}
      <div className="absolute inset-0 translate-x-[3px] translate-y-[4px]">
        <Sheet />
      </div>
      <PageFlip key={page} flipping={phase === 'flipping'}>
        <Sheet>
          {phase === 'cover' && <CoverPage />}
          {(phase === 'chapter' || phase === 'flipping') && <ChapterPage renderItem={renderItem} />}
          {phase === 'ending' && <EndingPage>{ending}</EndingPage>}
        </Sheet>
      </PageFlip>
      <Pencil lifts={lifts} />
    </div>
  )
}
