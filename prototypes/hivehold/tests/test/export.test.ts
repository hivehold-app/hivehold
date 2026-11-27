import { afterEach, describe, expect, it, vi } from 'vitest'
import { HEALTH_START } from '@/app/rules'
import { useApp } from '@/app/store'
import { CSV_COLUMNS, buildExport, downloadText, fileName, toCsv, type Note, type QuizAttempt } from '@/test/export'
import { TASKS, TASK_ORDER } from '@/test/tasks'
import type { TaskSummary } from '@/test/tracker'

const t2Extras = { timeToFirstReactMs: null, logSource: 'home' as const, bannerShownCount: 0, snoozed: false }

const summaryFor = (id: (typeof TASK_ORDER)[number], i: number): TaskSummary => ({
  id,
  rq: TASKS[id].rq,
  requirement: TASKS[id].requirement,
  startedAtMs: 1000 * i,
  endedAtMs: 1000 * i + 500,
  timeMs: 500,
  optimalTaps: TASKS[id].optimalTaps,
  observedTaps: 3,
  onPathTaps: 2,
  offPathTaps: 1,
  deadTaps: 0,
  lockedTaps: 0,
  offPathScreens: id === 'T2' ? ['calendar', 'hive'] : [],
  outcome: 'completed',
  ...(id === 'T2' ? { extras: t2Extras } : {}),
})

const attempts: QuizAttempt[] = [
  { quizId: 'late-whose', answer: 'Maya', correct: false, atMs: 100 },
  { quizId: 'late-whose', answer: 'Sam', correct: true, atMs: 200 },
  { quizId: 'today-mine', answer: 'take out trash', correct: true, atMs: 300 },
]

const notes: Note[] = [{ atMs: 2100, taskId: 'T2', text: 'hesitated, then said "oh, the bins", fine' }]

const build = (over: { attempts?: QuizAttempt[]; notes?: Note[]; facilitatorNotes?: string } = {}) =>
  buildExport({
    meta: { participantId: 'P03', facilitator: 'Ana', noteTaker: 'Ben', device: 'MacBook Air', soundOn: false },
    startedAtEpoch: Date.UTC(2026, 10, 25, 22, 30),
    endedAtEpoch: Date.UTC(2026, 10, 25, 22, 50),
    summaries: TASK_ORDER.map(summaryFor),
    attempts: over.attempts ?? attempts,
    notes: over.notes ?? notes,
    survey: { findEase: 2, logEase: 1, swapEase: null, oneWord: 'cute' },
    facilitatorNotes: over.facilitatorNotes ?? 'smooth run',
    events: [],
  })

describe('export', () => {
  afterEach(() => useApp.setState({ health: HEALTH_START }))

  it('keeps T2 extras in the JSON', () => {
    expect(build().tasks[2].extras).toEqual(t2Extras)
  })

  it('appends untasked notes to the facilitator notes as timed lines', () => {
    const untasked: Note[] = [
      { atMs: 65_000, taskId: null, text: 'asked about the bear' },
      { atMs: 3_725_000, taskId: null, text: 'phone slipped' },
      ...notes,
    ]
    expect(build({ notes: untasked }).facilitatorNotes).toBe('smooth run\n[01:05] asked about the bear\n[62:05] phone slipped')
    expect(build({ notes: untasked, facilitatorNotes: '' }).facilitatorNotes).toBe(
      '[01:05] asked about the bear\n[62:05] phone slipped',
    )
    expect(build().facilitatorNotes).toBe('smooth run')
  })

  it("keeps the tester's correct answer as the key when the live key has moved", () => {
    useApp.setState({ health: HEALTH_START + 10 })
    const answered = [{ quizId: 'hive-trend', answer: 'better', correct: true, atMs: 900 }]
    useApp.setState({ health: HEALTH_START })
    const f = build({ attempts: answered })
    expect(f.quizzes.find((q) => q.id === 'hive-trend')!.correctAnswer).toBe('better')
    expect(build({ attempts: [] }).quizzes.find((q) => q.id === 'hive-trend')!.correctAnswer).toBe('same')
  })

  it('writes the CSV header and one row per task in order', () => {
    const lines = toCsv(build()).trimEnd().split('\r\n')
    expect(lines[0]).toBe(CSV_COLUMNS.join(','))
    expect(lines).toHaveLength(6)
    expect(lines.slice(1).map((l) => l.split(',')[1])).toEqual(TASK_ORDER)
  })

  it('fills the T1 row: blank lost incidents, n/m first-try, wrong attempts, survey', () => {
    const row = toCsv(build()).split('\r\n')[1].split(',')
    const col = (name: string) => row[CSV_COLUMNS.indexOf(name)]
    expect(col('lostIncidents')).toBe('')
    expect(col('quizFirstTryCorrect')).toBe('1/4')
    expect(col('quizWrongAttempts')).toBe('1')
    expect(col('findEase')).toBe('2')
    expect(col('swapEase')).toBe('')
  })

  it('quotes a note containing a comma and quotes', () => {
    const csv = toCsv(build())
    expect(csv).toContain('"hesitated, then said ""oh, the bins"", fine"')
    expect(csv).toContain(',calendar;hive,')
  })

  it('names files by participant and local time', () => {
    expect(fileName('P03', new Date(2026, 10, 25, 14, 30), 'json')).toBe('hivehold_P03_2026-11-25_1430.json')
    expect(fileName('P03', new Date(2026, 0, 5, 9, 4), 'csv')).toBe('hivehold_P03_2026-01-05_0904.csv')
  })

  it('puts quiz attempts under quizzes and the task summary', () => {
    const f = build()
    const late = f.quizzes.find((q) => q.id === 'late-whose')!
    expect(late.taskId).toBe('T1')
    expect(late.correctAnswer).toBe('Sam')
    expect(late.attempts).toHaveLength(2)
    const t1 = f.tasks.find((t) => t.id === 'T1')!
    expect(t1.quizzes).toEqual([
      { id: 'late-what', firstTryCorrect: false, attempts: 0 },
      { id: 'late-whose', firstTryCorrect: false, attempts: 2 },
      { id: 'today-mine', firstTryCorrect: true, attempts: 1 },
      { id: 'hive-overall', firstTryCorrect: false, attempts: 0 },
    ])
    expect(f.quizzes.find((q) => q.id === 'reminder-meaning')!.correctAnswer).toBe('take out the trash')
    expect(['better', 'same', 'worse']).toContain(f.quizzes.find((q) => q.id === 'hive-trend')!.correctAnswer)
    expect(f.tasks.find((t) => t.id === 'T2')!.notes).toEqual(notes)
  })

  it('stamps build, session times and task start times', () => {
    const f = build()
    expect(f.schemaVersion).toBe(1)
    expect(f.build).toEqual({ appVersion: __APP_VERSION__, mode: 'test' })
    expect(f.session.startedAt).toBe('2026-11-25T22:30:00.000Z')
    expect(f.session.durationMs).toBe(20 * 60 * 1000)
    expect(f.tasks[1].startedAt).toBe('2026-11-25T22:30:01.000Z')
    expect(f.tasks[0]).not.toHaveProperty('startedAtMs')
    expect(f.tasks[0]).not.toHaveProperty('endedAtMs')
  })
})

describe('downloadText', () => {
  const { createObjectURL, revokeObjectURL } = URL
  afterEach(() => {
    vi.useRealTimers()
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = revokeObjectURL
  })

  // WebKit cancels a blob download whose URL is revoked straight after click().
  it('revokes the object URL only after a delay', () => {
    vi.useFakeTimers()
    const revoke = vi.fn()
    URL.createObjectURL = () => 'blob:probe'
    URL.revokeObjectURL = revoke
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    downloadText('a.json', '{}', 'application/json')
    expect(click).toHaveBeenCalledTimes(1)
    expect(revoke).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1000)
    expect(revoke).toHaveBeenCalledWith('blob:probe')
    click.mockRestore()
  })
})
