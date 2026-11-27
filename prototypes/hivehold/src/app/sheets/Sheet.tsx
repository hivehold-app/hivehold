import { useEffect, type ReactNode } from 'react'
import { motion, type PanInfo } from 'motion/react'
import { PhoneScroll } from '../components/PhoneScroll'
import { useApp } from '../store'
import { Tappable } from '../track'
import type { SheetId } from '../types'

const SPRING = { type: 'spring', damping: 32, stiffness: 340 } as const

// Dragged this far (pt) or flicked this fast (pt/s), the sheet closes.
const CLOSE_OFFSET = 120
const CLOSE_VELOCITY = 600

const close = () => useApp.getState().closeSheet()

// iOS-style bottom sheet over the whole phone screen, tab bar and status bar
// included. The backdrop is a `<id>.cancel` target, so a press on it closes the
// sheet and is never logged as a dead tap above the catcher's box.
export function Sheet({ id, title, subtitle, children }: { id: SheetId; title: string; subtitle?: string; children: ReactNode }) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > CLOSE_OFFSET || info.velocity.y > CLOSE_VELOCITY) close()
  }

  return (
    <div className="absolute inset-0">
      <motion.div
        className="pointer-events-auto absolute inset-0 bg-ink/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        <Tappable id={`${id}.cancel`} as="div" onTap={close} className="h-full w-full">
          <span className="sr-only">Close</span>
        </Tappable>
      </motion.div>
      <motion.section
        role="dialog"
        aria-label={title}
        className="pointer-events-auto absolute inset-x-0 bottom-0 flex max-h-[88%] flex-col rounded-t-[32px] border-2 border-b-0 border-ink bg-paper pb-[34px]"
        initial={{ y: '100%' }}
        animate={{ y: 0, transition: SPRING }}
        exit={{ y: '100%', transition: { type: 'tween', ease: 'easeIn', duration: 0.22 } }}
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.8 }}
        onDragEnd={onDragEnd}
      >
        <div className="mx-auto mt-2 h-[5px] w-[40px] shrink-0 rounded-full bg-graphite/40" aria-hidden="true" />
        <header className="flex shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-3">
          <div className="min-w-0">
            <h2 className="font-display text-[24px] font-semibold leading-tight text-ink">{title}</h2>
            {subtitle && <p className="mt-0.5 truncate font-body text-[15px] font-semibold text-graphite">{subtitle}</p>}
          </div>
          <Tappable id={`${id}.cancel`} onTap={close} className="-mr-2 -mt-1 rounded-xl px-2 py-2 font-display text-[17px] font-medium text-graphite">
            Cancel
          </Tappable>
        </header>
        <PhoneScroll contentClassName="flex flex-col gap-5 px-5 pb-2 pt-1">{children}</PhoneScroll>
      </motion.section>
    </div>
  )
}
