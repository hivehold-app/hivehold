import { QUIZZES } from './quizzes'
import { TASK_ORDER, type TaskId } from './tasks'
import type { LoggedEvent, TaskSummary } from './tracker'

// The Test-mode session file (spec §8.2) and its one-row-per-task CSV (spec §8.3).
// Pure apart from downloadText.

export type SessionMeta = { participantId: string; facilitator: string; noteTaker: string; device: string; soundOn: boolean }
export type QuizAttempt = { quizId: string; answer: string; correct: boolean; atMs: number }
export type Note = { atMs: number; taskId: TaskId | null; text: string }
export type Rating = 1 | 2 | 3 | 4 | 5 | null
export type Survey = { findEase: Rating; logEase: Rating; swapEase: Rating; oneWord: string }

type TaskQuizSummary = { id: string; firstTryCorrect: boolean; attempts: number }

export type ExportFile = {
  schemaVersion: 1
  build: { appVersion: string; mode: 'test' }
  session: SessionMeta & { startedAt: string; endedAt: string; durationMs: number }
  tasks: (Omit<TaskSummary, 'startedAtMs' | 'endedAtMs'> & {
    startedAt: string | null
    quizzes: TaskQuizSummary[]
    notes: Note[]
  })[]
  quizzes: { id: string; taskId: TaskId; question: string; correctAnswer: string; attempts: QuizAttempt[] }[]
  survey: Survey
  facilitatorNotes: string
  events: LoggedEvent[]
}

const iso = (epoch: number) => new Date(epoch).toISOString()

// mm:ss from session-relative ms; minutes run past 59.
const clock = (ms: number) => {
  const sec = Math.floor(ms / 1000)
  return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`
}

export function buildExport(input: {
  meta: SessionMeta
  startedAtEpoch: number // wall-clock epoch at t0, the moment event times are measured from
  endedAtEpoch: number
  summaries: TaskSummary[]
  attempts: QuizAttempt[]
  notes: Note[]
  survey: Survey
  facilitatorNotes: string
  events: LoggedEvent[]
}): ExportFile {
  const { meta, startedAtEpoch, endedAtEpoch, attempts } = input

  const quizzes = Object.values(QUIZZES).map((q) => {
    const own = attempts.filter((a) => a.quizId === q.id)
    // The answer the tester got right, when they did: hive-trend's key can move later in ch4.
    // Otherwise the key as it stands at export time.
    const answered = own.filter((a) => a.correct).at(-1)?.answer
    const key = q.kind === 'short' ? q.correctLabel : typeof q.correct === 'function' ? q.correct() : q.correct
    return { id: q.id, taskId: q.taskId, question: q.question, correctAnswer: answered ?? key, attempts: own }
  })

  // Notes taken with no task running go into the free-text notes, one line each.
  const untasked = input.notes.filter((n) => n.taskId === null).map((n) => `[${clock(n.atMs)}] ${n.text}`)
  const facilitatorNotes = [input.facilitatorNotes, ...untasked].filter((l) => l !== '').join('\n')

  const tasks = TASK_ORDER.flatMap((id) => {
    const summary = input.summaries.find((s) => s.id === id)
    if (!summary) return []
    const { startedAtMs, ...withEnd } = summary
    const rest: Omit<TaskSummary, 'startedAtMs' | 'endedAtMs'> & { endedAtMs?: number | null } = { ...withEnd }
    delete rest.endedAtMs
    return [
      {
        ...rest,
        startedAt: startedAtMs === null ? null : iso(startedAtEpoch + startedAtMs),
        // A quiz with no attempts was skipped: not first-try correct.
        quizzes: quizzes
          .filter((q) => q.taskId === id)
          .map((q) => ({ id: q.id, firstTryCorrect: q.attempts[0]?.correct ?? false, attempts: q.attempts.length })),
        notes: input.notes.filter((n) => n.taskId === id),
      },
    ]
  })

  return {
    schemaVersion: 1,
    build: { appVersion: __APP_VERSION__, mode: 'test' },
    session: { ...meta, startedAt: iso(startedAtEpoch), endedAt: iso(endedAtEpoch), durationMs: endedAtEpoch - startedAtEpoch },
    tasks,
    quizzes,
    survey: input.survey,
    facilitatorNotes,
    events: input.events,
  }
}

export const CSV_COLUMNS: string[] = [
  'participantId',
  'taskId',
  'rq',
  'requirement',
  'timeMs',
  'lostIncidents',
  'optimalTaps',
  'observedTaps',
  'onPathTaps',
  'offPathTaps',
  'deadTaps',
  'lockedTaps',
  'offPathScreens',
  'quizFirstTryCorrect',
  'quizWrongAttempts',
  'outcome',
  'notes',
  'findEase',
  'logEase',
  'swapEase',
]

// RFC 4180: quote a field holding a comma, quote or line break; double inner quotes.
const csvField = (v: string | number | null): string => {
  const s = v === null ? '' : String(v)
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function toCsv(f: ExportFile): string {
  const wrongBy = (taskId: TaskId) =>
    f.quizzes.filter((q) => q.taskId === taskId).reduce((n, q) => n + q.attempts.filter((a) => !a.correct).length, 0)

  const rows = f.tasks.map((t) => {
    const row: Record<string, string | number | null> = {
      participantId: f.session.participantId,
      taskId: t.id,
      rq: t.rq.join(';'),
      requirement: t.requirement,
      timeMs: t.timeMs,
      lostIncidents: '', // filled by the note-taker from the recording
      optimalTaps: t.optimalTaps,
      observedTaps: t.observedTaps,
      onPathTaps: t.onPathTaps,
      offPathTaps: t.offPathTaps,
      deadTaps: t.deadTaps,
      lockedTaps: t.lockedTaps,
      offPathScreens: t.offPathScreens.join(';'),
      quizFirstTryCorrect: `${t.quizzes.filter((q) => q.firstTryCorrect).length}/${t.quizzes.length}`,
      quizWrongAttempts: wrongBy(t.id),
      outcome: t.outcome,
      notes: t.notes.map((n) => n.text).join(';'),
      findEase: f.survey.findEase,
      logEase: f.survey.logEase,
      swapEase: f.survey.swapEase,
    }
    return CSV_COLUMNS.map((c) => csvField(row[c])).join(',')
  })

  return [CSV_COLUMNS.join(','), ...rows].join('\r\n') + '\r\n'
}

const pad = (n: number) => String(n).padStart(2, '0')

// hivehold_P03_2026-11-25_1430.json, in local time.
export function fileName(participantId: string, at: Date, ext: 'json' | 'csv'): string {
  const date = `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`
  return `hivehold_${participantId}_${date}_${pad(at.getHours())}${pad(at.getMinutes())}.${ext}`
}

export function downloadText(name: string, text: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  // WebKit cancels the download if the URL is revoked synchronously.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
