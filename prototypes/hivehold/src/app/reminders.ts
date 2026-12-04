import { subscribe } from '@/events/bus'
import { useApp } from './store'
import { later, onClear } from './timers'
import type { Notification } from './types'

// Lives in rules.ts so the store can use it without importing this module.
export { SWAP_REPLY_MS } from './rules'

export const REMINDER = { afterSheetMs: 5000, fallbackMs: 20000, repeatMs: 30000, snoozeMs: 20000, collapseMs: 8000 }

const TRASH_NOTIFICATION: Notification = {
  id: 'trash',
  kind: 'trash',
  title: 'Bins night 🗑️',
  body: "Pickup is tomorrow at 7 am. Log it once they're out.",
  actions: ['log', 'snooze', 'swap'],
  collapsed: false,
}

const noop = () => {}

// The running reminder's show() when it was started untimed (present mode),
// so the desk's "send reminder" control can drop the banner.
let manualShow: (() => void) | null = null
let cancelLooseCollapse = noop

// Present mode's desk control, available on every page. On bins night it goes
// through the chapter's reminder; anywhere else it drops a one-off banner that
// collapses the same way.
export function triggerTrashReminder(): void {
  if (manualShow) return manualShow()
  cancelLooseCollapse()
  useApp.getState().showNotification(TRASH_NOTIFICATION)
  cancelLooseCollapse = later(REMINDER.collapseMs, () => useApp.getState().collapseNotification('trash'))
}

// Spec §6.2 chapter 2: the first banner drops 5 s after the add sheet opens or
// at 20 s, whichever comes first; it collapses after 8 s and re-drops every
// 30 s (or once 20 s after a snooze) until trash is logged.
// With `timed: false` (present mode) nothing drops on its own: each banner
// comes from triggerTrashReminder(), and it still collapses after 8 s.
export function startTrashReminder({ timed = true }: { timed?: boolean } = {}): () => void {
  if (useApp.getState().chores.find((c) => c.id === 'trash')?.doneAt) return noop

  let cancelFallback = noop
  let cancelAfterSheet: (() => void) | null = null
  let cancelNext = noop
  let cancelCollapse = noop
  let shownOnce = false

  const show = (): void => {
    shownOnce = true
    cancelFallback()
    cancelAfterSheet?.()
    cancelCollapse()
    useApp.getState().showNotification(TRASH_NOTIFICATION)
    cancelCollapse = later(REMINDER.collapseMs, () => useApp.getState().collapseNotification('trash'))
    if (timed) cancelNext = later(REMINDER.repeatMs, show)
  }

  const unsubscribe = subscribe((e) => {
    if (e.type === 'sheet.opened' && e.id === 'add' && timed && !shownOnce && !cancelAfterSheet) {
      cancelAfterSheet = later(REMINDER.afterSheetMs, show)
    } else if (e.type === 'notification.action' && e.id === 'trash' && e.action === 'snooze' && timed) {
      cancelNext()
      cancelCollapse()
      cancelNext = later(REMINDER.snoozeMs, show)
    } else if (e.type === 'chore.logged' && e.choreId === 'trash') {
      stop()
    }
  })

  const unregister = onClear(() => stop())

  function stop(): void {
    unsubscribe()
    unregister()
    cancelFallback()
    cancelAfterSheet?.()
    cancelNext()
    cancelCollapse()
    if (manualShow === show) manualShow = null
  }

  if (timed) cancelFallback = later(REMINDER.fallbackMs, show)
  else manualShow = show
  // The chapter's cleanup also takes down a banner still showing, so it can't
  // be tapped on a later page (a late log there would reset Maya's streak).
  return () => {
    stop()
    if (useApp.getState().notifications.some((n) => n.id === 'trash')) useApp.getState().dismissNotification('trash')
  }
}
