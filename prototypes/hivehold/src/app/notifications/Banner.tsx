import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { QueenBee } from '../components/QueenBee'
import { useApp } from '../store'
import { later } from '../timers'
import { Tappable } from '../track'
import type { Notification } from '../types'

// Swap results have no actions and leave on their own.
const AUTO_DISMISS_MS = 4000

const ACTION_LABEL = { log: 'Log it', snooze: 'Snooze 30 min', swap: 'Ask to swap' }

function AppIcon({ size }: { size: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-[10px] border-2 border-ink bg-paper"
      style={{ width: size, height: size }}
    >
      <QueenBee mood="cheerful" size={size - 8} />
    </span>
  )
}

// An iOS banner. A collapsed one is a slim pill with a card edge peeking out
// beneath it, as a stacked notification; tapping it opens the full banner.
export function Banner({ n }: { n: Notification }) {
  // Opening a collapsed banner is local; the store re-collapsing it (after a
  // re-drop) wins again. Adjusted while rendering, no effects.
  const [opened, setOpened] = useState(false)
  const [prevCollapsed, setPrevCollapsed] = useState(n.collapsed)
  if (prevCollapsed !== n.collapsed) {
    setPrevCollapsed(n.collapsed)
    setOpened(false)
  }
  const collapsed = n.collapsed && !opened

  useEffect(() => {
    if (n.actions.length > 0) return
    return later(AUTO_DISMISS_MS, () => useApp.getState().dismissNotification(n.id))
  }, [n.id, n.actions.length])

  return (
    <motion.div
      layout
      initial={{ y: -140, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -140, opacity: 0 }}
      transition={{ type: 'spring', damping: 28, stiffness: 320 }}
      className="pointer-events-auto"
    >
      {collapsed ? (
        <div className="relative mx-auto w-[92%]">
          <div className="absolute inset-x-3 -bottom-1.5 h-4 rounded-b-2xl bg-white/70 shadow-sm" aria-hidden="true" />
          <Tappable
            id={`banner.${n.id}.open`}
            onTap={() => setOpened(true)}
            className="relative flex w-full items-center gap-2.5 rounded-full bg-white/95 px-3 py-1.5 text-left shadow-[0_6px_20px_-6px_rgba(31,26,20,0.35)] backdrop-blur"
          >
            <AppIcon size={28} />
            <span className="min-w-0 flex-1 truncate font-ios text-[14px] font-semibold text-ink">{n.title}</span>
            <span className="font-ios text-[12px] text-graphite">now</span>
          </Tappable>
        </div>
      ) : (
        <div
          role="alert"
          className="flex flex-col gap-2.5 rounded-[26px] bg-white/95 p-3 shadow-[0_10px_30px_-8px_rgba(31,26,20,0.4)] backdrop-blur"
        >
          <div className="flex items-start gap-3">
            <AppIcon size={40} />
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-ios text-[13px] text-graphite">Hivehold · now</span>
              <span className="font-ios text-[16px] font-semibold leading-snug text-ink">{n.title}</span>
              <span className="font-ios text-[15px] leading-snug text-ink">{n.body}</span>
            </div>
          </div>
          {n.actions.length > 0 && (
            <div className="flex gap-1.5">
              {n.actions.map((a) => (
                <Tappable
                  key={a}
                  id={`banner.${n.id}.${a}`}
                  onTap={() => useApp.getState().notificationAction(n.id, a)}
                  className={`flex-1 rounded-xl px-1 py-2 font-ios text-[14px] font-semibold text-ink ${
                    a === 'log' ? 'bg-honey' : 'bg-desk'
                  }`}
                >
                  {ACTION_LABEL[a]}
                </Tappable>
              ))}
            </div>
          )}
        </div>
      )}
    </motion.div>
  )
}
