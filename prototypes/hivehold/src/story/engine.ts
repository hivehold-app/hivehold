import { create } from 'zustand'
import { emit, subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'
import { greetingFor, useApp } from '@/app/store'
import { CHAPTERS } from './chapters'
import type { ActionItem, Chapter, Item, Mode } from './types'

export const FLIP_DELAY_MS = 900 // let the last scribble land
export const FLIP_MS = 700

export type StoryState = {
  mode: Mode
  phase: 'cover' | 'chapter' | 'flipping' | 'ending'
  index: number
  items: Item[]
  crossed: Record<string, 'done' | 'skipped'>
  revealed: Record<string, boolean>
}

export type StoryActions = {
  init(mode: Mode, chapters?: Chapter[]): void
  begin(): void
  cross(itemId: string, how?: 'done' | 'skipped'): void
  restart(): void
  jumpTo(index: number): void
}

// Present mode has no quizzes: each becomes its presentAlt action (same id and
// text unless the alt overrides the text), or is dropped. It is also free roam,
// so its lines cross in any order: no item waits on another.
export function resolveItems(ch: Chapter, mode: Mode): Item[] {
  if (mode === 'test') return ch.items
  return ch.items.flatMap((item): Item[] => {
    const action: ActionItem | undefined =
      item.kind === 'action'
        ? { ...item }
        : item.presentAlt && {
            ...item.presentAlt,
            kind: 'action',
            id: item.id,
            text: item.presentAlt.text ?? item.text,
            taskId: item.taskId,
          }
    if (!action) return []
    delete action.after
    delete action.hiddenWhileBlocked
    return [action]
  })
}

// Test mode locks anything done out of order (spec §6.4); Present mode only
// what would make a later page impossible.
export const locksFor = (ch: Chapter | undefined, mode: Mode): string[] =>
  (mode === 'present' ? ch?.presentLocks : ch?.locks) ?? []

// An item also stays hidden while the item it follows is, so a follow-up line
// can't give away a reminder that hasn't arrived yet. `seen` stops an `after`
// cycle (a chapter with one could never finish anyway) from recursing forever.
function isHidden(item: Item, s: StoryState, seen = new Set<string>()): boolean {
  if (item.hiddenUntil && !s.revealed[item.id]) return true
  if (item.kind === 'action' && item.hiddenWhileBlocked && item.after && !s.crossed[item.after]) return true
  if (!item.after || seen.has(item.id)) return false
  seen.add(item.id)
  const target = s.items.find((i) => i.id === item.after)
  return !!target && isHidden(target, s, seen)
}
export const isBlocked = (item: Item, s: StoryState): boolean => !!item.after && !s.crossed[item.after]

export function visibleItems(s: StoryState): Item[] {
  return s.items.filter((item) => !isHidden(item, s))
}

// Handles and the chapter list live outside state so the store stays plain data.
let chapters: Chapter[] = CHAPTERS
let unsubscribe: (() => void) | null = null
let cleanup: (() => void) | null = null
let flipTimer: ReturnType<typeof setTimeout> | null = null

// The chapter list init() was given, so the shell can show a page's title and situation.
export const chapterAt = (index: number): Chapter | undefined => chapters[index]

function stopChapter(): void {
  if (flipTimer) clearTimeout(flipTimer)
  flipTimer = null
  const fn = cleanup
  cleanup = null
  fn?.()
}

export const useStory = create<StoryState & StoryActions>()((set, get) => {
  const coverState = (mode: Mode): StoryState => ({
    mode,
    phase: 'cover',
    index: 0,
    items: chapters.length ? resolveItems(chapters[0], mode) : [],
    crossed: {},
    revealed: {},
  })

  // The cover uses chapter 1's locks.
  const lockCover = (): void => useApp.getState().setLocks(locksFor(chapters[0], get().mode))

  const startChapter = (index: number): void => {
    const ch = chapters[index]
    // Every chapter starts from the same screen with its own locks (spec §6.4).
    const { setLocks, goHome, setClock, setQueen } = useApp.getState()
    setLocks(locksFor(ch, get().mode))
    goHome()
    setClock(ch.clock)
    setQueen(greetingFor(ch.clock), 'cheerful')
    set({ phase: 'chapter', index, items: resolveItems(ch, get().mode), crossed: {}, revealed: {} })
    cleanup = ch.enter?.(get().mode) ?? null
    emit({ type: 'story.chapterStarted', chapterId: ch.id })
    // Goals already met (e.g. trash logged back in ch1, or on resume) would
    // otherwise never cross, since their events have passed. Item order lets a
    // newly crossed item unblock a later one.
    const app = useApp.getState()
    for (const item of get().items) {
      const s = get()
      if (item.kind !== 'action' || !item.satisfied || s.crossed[item.id] || isBlocked(item, s)) continue
      if (!item.satisfied(app)) continue
      if (isHidden(item, s)) reveal(item.id)
      markCrossed(item, 'done')
    }
  }

  const reveal = (itemId: string): void => {
    set({ revealed: { ...get().revealed, [itemId]: true } })
    emit({ type: 'story.itemRevealed', itemId })
  }

  const markCrossed = (item: Item, how: 'done' | 'skipped'): void => {
    set({ crossed: { ...get().crossed, [item.id]: how } })
    emit({ type: 'story.itemCrossed', itemId: item.id, taskId: item.taskId, how })
    // A goal met while its item was still blocked (the trash logged before the
    // reminder quiz was answered) crosses as soon as it unblocks.
    const app = useApp.getState()
    for (const next of get().items) {
      if (next.kind !== 'action' || next.after !== item.id || !next.satisfied || get().crossed[next.id]) continue
      if (!next.satisfied(app)) continue
      if (isHidden(next, get())) reveal(next.id)
      markCrossed(next, 'done')
    }
    const s = get()
    if (s.items.every((i) => s.crossed[i.id])) scheduleFlip()
  }

  const scheduleFlip = (): void => {
    if (flipTimer) return // an unblocked item's crossing already scheduled it
    flipTimer = setTimeout(() => {
      set({ phase: 'flipping' })
      flipTimer = setTimeout(() => {
        flipTimer = null
        const ch = chapters[get().index]
        stopChapter()
        emit({ type: 'story.chapterEnded', chapterId: ch.id })
        if (get().index + 1 < chapters.length) {
          startChapter(get().index + 1)
        } else {
          // The Queen's proud ending line shows on Home.
          useApp.getState().setLocks([])
          useApp.getState().goHome()
          set({ phase: 'ending' })
          emit({ type: 'story.ended' })
        }
      }, FLIP_MS)
    }, FLIP_DELAY_MS)
  }

  const handle = (e: BusEvent): void => {
    if (e.type.startsWith('story.') || get().phase !== 'chapter') return
    for (const item of get().items) {
      const s = get()
      if (s.crossed[item.id]) continue
      // A hidden item whose goal is met first is revealed and crossed at once.
      if (item.kind === 'action' && !isBlocked(item, s) && item.done(e)) {
        if (isHidden(item, s)) reveal(item.id)
        markCrossed(item, 'done')
      } else if (item.hiddenUntil && !s.revealed[item.id] && item.hiddenUntil(e)) {
        // Blocked items reveal too, so they show the moment they unblock.
        reveal(item.id)
      }
    }
  }

  return {
    ...coverState('present'),

    init(mode, list = CHAPTERS) {
      unsubscribe?.()
      stopChapter()
      chapters = list
      set(coverState(mode))
      lockCover()
      unsubscribe = subscribe(handle)
    },

    begin() {
      if (get().phase !== 'cover' || !chapters.length) return
      startChapter(0)
    },

    // Quizzes and the facilitator's Skip cross items directly. Hiddenness is
    // ignored (the item is revealed), but a blocked item stays open.
    cross(itemId, how = 'done') {
      const s = get()
      if (s.phase !== 'chapter') return
      const item = s.items.find((i) => i.id === itemId)
      if (!item || s.crossed[itemId] || isBlocked(item, s)) return
      if (isHidden(item, s)) reveal(itemId)
      markCrossed(item, how)
    },

    restart() {
      stopChapter()
      useApp.getState().reset()
      set(coverState(get().mode))
      lockCover()
    },

    jumpTo(index) {
      if (index < 0 || index >= chapters.length) return
      stopChapter()
      startChapter(index)
    },
  }
})
