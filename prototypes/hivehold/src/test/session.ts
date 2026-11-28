import { create } from 'zustand'
import { subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'
import { currentScreen, useApp } from '@/app/store'
import { useStory } from '@/story/engine'
import { sound } from '@/shell/sound'
import type { Note, QuizAttempt, SessionMeta, Survey } from './export'
import type { TaskId } from './tasks'
import { createTracker, type LoggedEvent } from './tracker'

// The Test-mode session (spec §7, §8): who is testing, where in the flow we
// are, and everything logged since "open the notebook". Times are ms since t0.

export type Phase = 'setup' | 'story' | 'survey' | 'thanks' | 'wrapup'
export type Tracker = ReturnType<typeof createTracker>

export type SessionState = {
  meta: SessionMeta | null
  phase: Phase
  startedAtEpoch: number | null // wall clock at t0
  endedAtEpoch: number | null // wall clock when the tester finished the survey
  t0: number | null // performance.now() at "open the notebook"
  tracker: Tracker
  events: LoggedEvent[]
  attempts: QuizAttempt[]
  notes: Note[]
  assisted: TaskId[]
  survey: Survey
  facilitatorNotes: string
}

export type SessionActions = {
  start(meta: SessionMeta): void
  record(e: BusEvent): void
  attempt(quizId: string, answer: string, correct: boolean): void
  addNote(text: string): void
  assist(): void
  skip(): void
  setSurvey(patch: Partial<Survey>): void
  setFacilitatorNotes(text: string): void
  finishStory(): void
  finishSurvey(): void
  openWrapUp(): void
  resetAll(): void
}

export const EMPTY_SURVEY: Survey = { findEase: null, logEase: null, swapEase: null, oneWord: '' }

const fresh = (): SessionState => ({
  meta: null,
  phase: 'setup',
  startedAtEpoch: null,
  endedAtEpoch: null,
  t0: null,
  tracker: createTracker(),
  events: [],
  attempts: [],
  notes: [],
  assisted: [],
  survey: { ...EMPTY_SURVEY },
  facilitatorNotes: '',
})

// While muted (a resume replaying a chapter's start), bus events are not logged.
let muted = false

export function quietly(fn: () => void): void {
  const was = muted
  muted = true
  try {
    fn()
  } finally {
    muted = was
  }
}

export const useSession = create<SessionState & SessionActions>()((set, get) => {
  // Session-relative time in whole ms; 0 before the clock starts.
  const now = (): number => {
    const { t0 } = get()
    return t0 === null ? 0 : Math.round(performance.now() - t0)
  }

  return {
    ...fresh(),

    start(meta) {
      sound.setEnabled(meta.soundOn)
      set({ ...fresh(), meta, phase: 'story' })
    },

    record(e) {
      const s = get()
      if (muted || s.phase === 'setup') return
      if (s.t0 === null) {
        // The clock starts with chapter 1, i.e. "open the notebook". Nothing before it counts.
        if (e.type !== 'story.chapterStarted') return
        set({ t0: performance.now(), startedAtEpoch: Date.now() })
      }
      // Kept by reference: the tracker may flip this event's onPath on a later locked tap.
      const logged = s.tracker.handle(e, now(), currentScreen(useApp.getState()).id)
      set({ events: [...get().events, logged] })
    },

    attempt(quizId, answer, correct) {
      set({ attempts: [...get().attempts, { quizId, answer, correct, atMs: now() }] })
    },

    addNote(text) {
      const trimmed = text.trim()
      if (!trimmed) return
      set({ notes: [...get().notes, { atMs: now(), taskId: get().tracker.currentTask(), text: trimmed }] })
    },

    assist() {
      const { tracker, assisted } = get()
      const id = tracker.currentTask()
      if (!id) return
      tracker.markAssisted(now())
      if (!assisted.includes(id)) set({ assisted: [...assisted, id] })
    },

    // Crosses the current task's open items as skipped; another task running
    // alongside it (A1 with T2) keeps going. Item order lets the reminder quiz
    // unblock the bins line after it.
    skip() {
      const id = get().tracker.markSkipped(now())
      if (!id) return
      for (const item of useStory.getState().items) {
        if (item.taskId === id && !useStory.getState().crossed[item.id]) useStory.getState().cross(item.id, 'skipped')
      }
      set({}) // the tracker changed in place; let the autosave see it
    },

    setSurvey(patch) {
      set({ survey: { ...get().survey, ...patch } })
    },

    setFacilitatorNotes(text) {
      set({ facilitatorNotes: text })
    },

    finishStory() {
      if (get().phase === 'story') set({ phase: 'survey' })
    },

    finishSurvey() {
      if (get().phase === 'survey') set({ phase: 'thanks', endedAtEpoch: Date.now() })
    },

    openWrapUp() {
      if (get().phase === 'thanks') set({ phase: 'wrapup' })
    },

    resetAll() {
      set(fresh())
    },
  }
})

// One subscription for the module's lifetime: every bus event is offered to the log.
subscribe((e) => useSession.getState().record(e))

// mm:ss from session-relative ms; minutes run past 59.
export function mmss(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000))
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
}
