import { create } from 'zustand'
import { emit } from '@/events/bus'
import { seed } from './seed'
import type { Clock, Notification, PersonId, QueenMood, Screen, SheetId, TabId } from './types'

// Everything here is plain serialisable data so Test mode can snapshot and
// restore it with useApp.setState.
export type AppState = ReturnType<typeof seed> & {
  tab: TabId
  stack: Screen[] // stack[0] is the tab root
  sheet: { id: SheetId; choreId?: string } | null
  notifications: Notification[]
  pendingSwap: { choreId: string; to: PersonId; offer: 'dishes' | null; status: 'waiting' | 'declined' } | null
  queen: { line: string; mood: QueenMood }
  lockedBubble: { target: string; at: number } | null
}

export type AppActions = {
  selectTab(tab: TabId): void
  push(s: Screen): void
  pop(): void
  openSheet(id: SheetId, choreId?: string): void
  closeSheet(): void
  tapLocked(target: string): void
  setClock(c: Clock): void
  setQueen(line: string, mood: QueenMood): void
  reset(): void
}

const LOCKED_BUBBLE_MS = 2200

// Every timer the app starts goes through `later` so reset() can cancel them
// all at once; handles live here, never in state.
const timers = new Set<ReturnType<typeof setTimeout>>()

export function later(ms: number, fn: () => void): () => void {
  const handle = setTimeout(() => {
    timers.delete(handle)
    fn()
  }, ms)
  timers.add(handle)
  return () => {
    clearTimeout(handle)
    timers.delete(handle)
  }
}

function clearTimers(): void {
  timers.forEach(clearTimeout)
  timers.clear()
}

let cancelLockedBubble: (() => void) | null = null

function initialState(): AppState {
  return {
    ...seed(),
    tab: 'home',
    stack: [{ id: 'home' }],
    sheet: null,
    notifications: [],
    pendingSwap: null,
    queen: { line: 'Good morning, Maya! The hive is humming along nicely today.', mood: 'cheerful' },
    lockedBubble: null,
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

  tapLocked(target) {
    cancelLockedBubble?.()
    set({ lockedBubble: { target, at: Date.now() } })
    cancelLockedBubble = later(LOCKED_BUBBLE_MS, () => {
      cancelLockedBubble = null
      set({ lockedBubble: null })
    })
    emit({ type: 'locked.tapped', target })
  },

  setClock(c) {
    set({ clock: c })
  },

  setQueen(line, mood) {
    set({ queen: { line, mood } })
  },

  reset() {
    clearTimers()
    cancelLockedBubble = null
    set(initialState())
  },
}))
