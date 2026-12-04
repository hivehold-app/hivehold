import { create } from 'zustand'
import { emit } from '@/events/bus'
import { HEALTH_LOG_ON_TIME, HEALTH_MAX, HEALTH_SWAP_ACCEPTED, isOnTime, SWAP_REPLY_MS } from './rules'
import { seed } from './seed'
import { clearTimers, later } from './timers'
import type {
  Clock,
  Day,
  LogbookRow,
  LogSource,
  Notification,
  PersonId,
  QueenMood,
  Screen,
  SheetId,
  TabId,
} from './types'

// Everything here is plain serialisable data so Test mode can snapshot and
// restore it with useApp.setState.
export type AppState = ReturnType<typeof seed> & {
  tab: TabId
  stack: Screen[] // stack[0] is the tab root
  sheet: { id: SheetId; choreId?: string } | null
  notifications: Notification[]
  pendingSwap: { choreId: string; to: PersonId; offer: 'dishes' | null; status: 'waiting' | 'declined' } | null
  queen: { line: string; mood: QueenMood }
  lockedBubble: { target: string; at: number; reason?: 'unbuilt' | 'story' } | null
  locks: string[] // tap-id patterns that are locked right now (see locks.ts)
}

export type AppActions = {
  selectTab(tab: TabId): void
  push(s: Screen): void
  pop(): void
  openSheet(id: SheetId, choreId?: string): void
  closeSheet(): void
  tapLocked(target: string, reason?: 'unbuilt' | 'story'): void
  setLocks(patterns: string[]): void
  goHome(): void
  setClock(c: Clock): void
  setQueen(line: string, mood: QueenMood): void
  logChore(choreId: string, source: LogSource): void
  addChore(input: { name: string; day: Day; owner: PersonId }): string
  requestSwap(choreId: string, to: PersonId, offer: 'dishes' | null): void
  showNotification(n: Notification): void
  notificationAction(id: string, action: 'log' | 'snooze' | 'swap'): void
  dismissNotification(id: string): void
  collapseNotification(id: string): void
  reset(): void
}

const LOCKED_BUBBLE_MS = 2200

let cancelLockedBubble: (() => void) | null = null
let cancelSwapReply: (() => void) | null = null
let swapNotificationCount = 0

const DAY_NAMES: Record<Day, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
}

// What the accepted-swap banner calls a chore; others fall back to its name.
const CHORE_ACTIVITY: Record<string, string> = { vacuum: 'vacuuming' }

// Logbook rows read in the past tense like the seed's; added chores get a tick.
const DONE_LABEL: Record<string, string> = {
  trash: 'Took out trash & recycling',
  bathroom: 'Cleaned the bathroom',
  vacuum: 'Vacuumed the living room',
  counters: 'Wiped kitchen counters',
  dishes: 'Did the dishes',
  fridge: 'Cleaned out the fridge',
  mop: 'Mopped the kitchen floor',
}

// Logbook style, e.g. { day: 'Wed', time: '18:40' } → "Wed 6:40 pm".
function logbookTime(c: Clock): string {
  const [h, m] = c.time.split(':').map(Number)
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${c.day} ${hour12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}

// The Queen's line of the day, fitted to the time on the phone's clock.
export function greetingFor(c: Clock): string {
  const h = Number(c.time.split(':')[0])
  if (h < 12) return 'Good morning, Maya! The hive is humming along nicely today.'
  if (h < 17) return 'Good afternoon, Maya! The hive is keeping busy.'
  return 'Good evening, Maya! The hive is settling in for the night.'
}

const addHealth = (h: number, delta: number) => Math.min(HEALTH_MAX, h + delta)

function initialState(): AppState {
  const start = seed()
  return {
    ...start,
    tab: 'home',
    stack: [{ id: 'home' }],
    sheet: null,
    notifications: [],
    pendingSwap: null,
    queen: { line: greetingFor(start.clock), mood: 'cheerful' },
    lockedBubble: null,
    locks: [],
  }
}

// choreId is left off entirely (not undefined) so events compare and export cleanly.
function emitOpened(s: Screen, via: 'push' | 'pop'): void {
  emit(
    s.choreId === undefined
      ? { type: 'screen.opened', screen: s.id, via }
      : { type: 'screen.opened', screen: s.id, via, choreId: s.choreId },
  )
}

export const currentScreen = (s: AppState): Screen => s.stack[s.stack.length - 1]

export const useApp = create<AppState & AppActions>()((set, get) => ({
  ...initialState(),

  selectTab(tab) {
    set({ tab, stack: [{ id: tab }] })
    emit({ type: 'tab.selected', tab })
    emit({ type: 'screen.opened', screen: tab, via: 'tab' })
  },

  push(s) {
    set({ stack: [...get().stack, s] })
    emitOpened(s, 'push')
  },

  pop() {
    const { stack } = get()
    if (stack.length <= 1) return
    const next = stack.slice(0, -1)
    set({ stack: next })
    emitOpened(next[next.length - 1], 'pop')
  },

  openSheet(id, choreId) {
    set({ sheet: choreId === undefined ? { id } : { id, choreId } })
    emit({ type: 'sheet.opened', id })
  },

  closeSheet() {
    const { sheet } = get()
    if (!sheet) return
    set({ sheet: null })
    emit({ type: 'sheet.closed', id: sheet.id })
  },

  tapLocked(target, reason = 'unbuilt') {
    cancelLockedBubble?.()
    set({ lockedBubble: { target, at: Date.now(), reason } })
    cancelLockedBubble = later(LOCKED_BUBBLE_MS, () => {
      cancelLockedBubble = null
      set({ lockedBubble: null })
    })
    emit({ type: 'locked.tapped', target })
  },

  setLocks(patterns) {
    set({ locks: patterns })
  },

  // Quietly back to the Home root with nothing open; emits nothing.
  goHome() {
    set({ tab: 'home', stack: [{ id: 'home' }], sheet: null })
  },

  setClock(c) {
    set({ clock: c })
  },

  setQueen(line, mood) {
    set({ queen: { line, mood } })
  },

  logChore(choreId, source) {
    const { chores, people, clock, health, logbook } = get()
    const chore = chores.find((c) => c.id === choreId)
    if (!chore || chore.doneAt) return
    const onTime = isOnTime(chore, clock)
    const row: LogbookRow = {
      id: `l${logbook.length + 1}`,
      who: chore.owner,
      what: DONE_LABEL[chore.id] ?? `${chore.name} ✓`,
      when: logbookTime(clock),
    }
    set({
      chores: chores.map((c) => (c.id === choreId ? { ...c, doneAt: clock } : c)),
      people: people.map((p) => (p.id === chore.owner ? { ...p, streak: onTime ? p.streak + 1 : 0 } : p)),
      health: onTime ? addHealth(health, HEALTH_LOG_ON_TIME) : health,
      logbook: [row, ...logbook],
      queen: onTime
        ? { line: 'On time. The hive hums.', mood: 'proud' }
        : { line: "Logged. Late happens, and the hive's glad it's done.", mood: 'concerned' },
    })
    emit({ type: 'chore.logged', choreId, source, onTime })
    if (choreId === 'trash' && get().notifications.some((n) => n.id === 'trash')) get().dismissNotification('trash')
  },

  addChore({ name, day, owner }) {
    const { chores } = get()
    const id = `added-${chores.filter((c) => c.id.startsWith('added-')).length + 1}`
    set({ chores: [...chores, { id, name, day, owner }] })
    emit({ type: 'chore.added', choreId: id, name, day, owner })
    return id
  },

  requestSwap(choreId, to, offer) {
    cancelSwapReply?.()
    set({ pendingSwap: { choreId, to, offer, status: 'waiting' } })
    emit({ type: 'swap.requested', choreId, to, offer })
    // Scripted reply: Jordan (free Friday) says yes, everyone else says no.
    cancelSwapReply = later(SWAP_REPLY_MS, () => {
      cancelSwapReply = null
      const { chores, people, health, logbook, pendingSwap } = get()
      const chore = chores.find((c) => c.id === choreId)
      const name = (id: PersonId) => people.find((p) => p.id === id)!.name
      if (!chore || !pendingSwap) return
      swapNotificationCount += 1
      if (to !== 'jordan') {
        set({ pendingSwap: { ...pendingSwap, status: 'declined' } })
        emit({ type: 'swap.declined', choreId, by: to })
        get().showNotification({
          id: `swap-declined-${swapNotificationCount}`,
          kind: 'swap-declined',
          title: `${name(to)} can't this time`,
          body: 'Maybe someone else in the hive is free?',
          actions: [],
          collapsed: false,
        })
        return
      }
      const from = chore.owner
      // First word of the chore name, e.g. "Vacuum living room" → "Vacuum".
      const short = chore.name.split(' ')[0]
      const row: LogbookRow = {
        id: `l${logbook.length + 1}`,
        who: to,
        what: `${name(to)} covers ${short} · on ${name(from)}'s behalf`,
        when: logbookTime(get().clock),
        onBehalfOf: from,
      }
      set({
        chores: chores.map((c) => {
          if (c.id === choreId) return { ...c, owner: to, coveredFor: from }
          if (offer === 'dishes' && c.id === 'dishes') return { ...c, owner: from }
          return c
        }),
        health: addHealth(health, HEALTH_SWAP_ACCEPTED),
        logbook: [row, ...logbook],
        queen: { line: `${name(to)}'s got your back. That's teamwork!`, mood: 'cheerful' },
        pendingSwap: null,
      })
      emit({ type: 'swap.accepted', choreId, by: to })
      get().showNotification({
        id: `swap-accepted-${swapNotificationCount}`,
        kind: 'swap-accepted',
        title: `${name(to)} accepted 🎉`,
        body: `${name(to)}'s got ${DAY_NAMES[chore.day]}'s ${CHORE_ACTIVITY[chore.id] ?? chore.name.toLowerCase()}.`,
        actions: [],
        collapsed: false,
      })
    })
  },

  // Re-showing an id replaces the entry in place, so a re-dropped banner
  // uncollapses instead of stacking a duplicate.
  showNotification(n) {
    const { notifications } = get()
    set({
      notifications: notifications.some((x) => x.id === n.id)
        ? notifications.map((x) => (x.id === n.id ? n : x))
        : [...notifications, n],
    })
    emit({ type: 'notification.shown', id: n.id })
  },

  notificationAction(id, action) {
    emit({ type: 'notification.action', id, action })
    if (action === 'log') {
      get().logChore('trash', 'banner')
      // Trash already logged (present mode can send the banner any time): logging
      // is a no-op, so take the banner down here instead.
      if (get().notifications.some((n) => n.id === id)) get().dismissNotification(id)
    } else if (action === 'snooze') get().dismissNotification(id)
    else if (id === 'trash') get().tapLocked(`banner.${id}.swap`)
  },

  dismissNotification(id) {
    set({ notifications: get().notifications.filter((n) => n.id !== id) })
    emit({ type: 'notification.dismissed', id })
  },

  collapseNotification(id) {
    set({ notifications: get().notifications.map((n) => (n.id === id ? { ...n, collapsed: true } : n)) })
  },

  reset() {
    clearTimers()
    cancelLockedBubble = null
    cancelSwapReply = null
    swapNotificationCount = 0
    set(initialState())
  },
}))
