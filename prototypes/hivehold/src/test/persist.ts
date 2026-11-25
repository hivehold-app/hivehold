import { emit } from '@/events/bus'
import { useApp, type AppState } from '@/app/store'
import { chapterAt, useStory, type StoryState } from '@/story/engine'
import { sound } from '@/shell/sound'
import { createTracker } from './tracker'
import { quietly, useSession, type SessionState } from './session'

// Cheap insurance against an accidental refresh (spec §3.5, Review Focus 3):
// every change to the session is mirrored to sessionStorage, and setup offers
// to resume from it. Exported IDs are remembered per browser in localStorage.

const SESSION_KEY = 'hivehold.session'
const EXPORTED_KEY = 'hivehold.exportedIds'

type SessionData = Omit<SessionState, 'tracker' | 't0'>
type StoryData = Pick<StoryState, 'phase' | 'index' | 'crossed' | 'revealed'>

export type Snapshot = {
  version: 1
  savedAtEpoch: number
  session: SessionData
  app: Partial<AppState>
  story: StoryData
  tracker: unknown
}

// Storage can be missing or full (private windows); losing the mirror must never break a session.
function storage(kind: 'session' | 'local'): Storage | null {
  try {
    return kind === 'session' ? window.sessionStorage : window.localStorage
  } catch {
    return null
  }
}

// The store's data fields, without its actions (which can't be serialised anyway).
function appData(): Partial<AppState> {
  return Object.fromEntries(
    Object.entries(useApp.getState()).filter(([, v]) => typeof v !== 'function'),
  ) as Partial<AppState>
}

let paused = false

export function saveSnapshot(): void {
  const s = useSession.getState()
  if (paused || s.phase === 'setup') return
  const { phase, index, crossed, revealed } = useStory.getState()
  const snap: Snapshot = {
    version: 1,
    savedAtEpoch: Date.now(),
    session: {
      meta: s.meta,
      phase: s.phase,
      startedAtEpoch: s.startedAtEpoch,
      endedAtEpoch: s.endedAtEpoch,
      events: s.events,
      attempts: s.attempts,
      notes: s.notes,
      assisted: s.assisted,
      survey: s.survey,
      facilitatorNotes: s.facilitatorNotes,
    },
    app: appData(),
    story: { phase, index, crossed, revealed },
    tracker: s.tracker.snapshot(),
  }
  try {
    storage('session')?.setItem(SESSION_KEY, JSON.stringify(snap))
  } catch {
    // Quota or serialisation trouble: carry on without the mirror.
  }
}

export function loadSnapshot(): Snapshot | null {
  try {
    const raw = storage('session')?.getItem(SESSION_KEY)
    if (!raw) return null
    const snap = JSON.parse(raw) as Snapshot
    return snap?.version === 1 && snap.session?.meta ? snap : null
  } catch {
    return null
  }
}

export function clearSnapshot(): void {
  try {
    storage('session')?.removeItem(SESSION_KEY)
  } catch {
    // nothing to clear
  }
}

// Mirrors every session change (each recorded event is one) to sessionStorage.
export function installAutosave(): () => void {
  return useSession.subscribe(() => saveSnapshot())
}

// Restores app, story and log, then re-enters the current chapter so its
// `enter` runs again (a pending trash reminder re-arms). The clock continues
// from the wall-clock start, so `t` keeps lining up with startedAt.
export function resume(snap: Snapshot): void {
  paused = true
  try {
    const tracker = createTracker()
    tracker.restore(snap.tracker)
    const { startedAtEpoch } = snap.session
    const t0 = startedAtEpoch === null ? null : performance.now() - (Date.now() - startedAtEpoch)
    // An untasked note explains the jump in event times in the export.
    const gapS = Math.max(0, Math.round((Date.now() - snap.savedAtEpoch) / 1000))
    const note = {
      atMs: t0 === null ? 0 : Math.round(performance.now() - t0),
      taskId: null,
      text: `resumed after refresh (gap ${gapS} s)`,
    }
    useSession.setState({ ...snap.session, notes: [...snap.session.notes, note], tracker, t0 })
    if (snap.session.meta) sound.setEnabled(snap.session.meta.soundOn)

    useApp.getState().reset()
    useApp.setState({ ...snap.app, lockedBubble: null })

    const { story } = snap
    if (snap.session.phase !== 'story' || story.phase === 'ending') {
      useStory.setState({
        phase: story.phase === 'cover' ? 'cover' : 'ending',
        index: story.index,
        crossed: story.crossed,
        revealed: story.revealed,
      })
      if (story.phase !== 'cover') useApp.getState().setLocks([])
      return
    }
    if (story.phase === 'cover') return // init('test') already left the story on the cover

    quietly(() => {
      useStory.getState().jumpTo(story.index)
      // Items crossed before the refresh (quizzes, skips) stay crossed.
      useStory.setState((s) => ({
        crossed: { ...story.crossed, ...s.crossed },
        revealed: { ...story.revealed, ...s.revealed },
      }))
      // A swap reply was on its way: ask again so the scripted answer still comes.
      const pending = useApp.getState().pendingSwap
      if (pending?.status === 'waiting') useApp.getState().requestSwap(pending.choreId, pending.to, pending.offer)
    })

    // Refreshed between the last cross and the page flip: move on, as the flip would have.
    const s = useStory.getState()
    if (s.items.length && s.items.every((i) => s.crossed[i.id])) {
      const ch = chapterAt(s.index)
      if (ch) emit({ type: 'story.chapterEnded', chapterId: ch.id })
      if (chapterAt(s.index + 1)) useStory.getState().jumpTo(s.index + 1)
      else {
        useApp.getState().setLocks([])
        useApp.getState().goHome()
        useStory.setState({ phase: 'ending' })
        emit({ type: 'story.ended' })
      }
    }
  } finally {
    paused = false
    saveSnapshot()
  }
}

export function exportedIds(): string[] {
  try {
    const raw = storage('local')?.getItem(EXPORTED_KEY)
    const ids: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

export function markExported(id: string): void {
  const ids = exportedIds()
  if (ids.includes(id)) return
  try {
    storage('local')?.setItem(EXPORTED_KEY, JSON.stringify([...ids, id]))
  } catch {
    // The warning is a nicety; a failed write just loses it.
  }
}
