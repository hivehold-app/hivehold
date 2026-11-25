import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emit } from '@/events/bus'
import { useApp } from '@/app/store'
import { useStory } from '@/story/engine'
import { useSession } from '@/test/session'

const META = { participantId: 'P03', facilitator: 'Ana', noteTaker: 'Ben', device: 'Study laptop', soundOn: false }
const TRASH = {
  id: 'trash',
  kind: 'trash' as const,
  title: 'Bins night 🗑️',
  body: "Pickup is tomorrow at 7 am. Log it once they're out.",
  actions: ['log' as const, 'snooze' as const, 'swap' as const],
  collapsed: false,
}

let clock = 0

beforeEach(() => {
  clock = 10_000
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  useApp.getState().reset()
  useStory.getState().init('test')
  useSession.getState().resetAll()
})

afterEach(() => {
  useStory.getState().restart()
  useSession.getState().resetAll()
  vi.restoreAllMocks()
})

describe('useSession', () => {
  it('logs nothing before "open the notebook", then stamps t, chapter, task and screen', () => {
    useSession.getState().start(META)
    emit({ type: 'ui.tap', target: 'home.meter', screen: 'home' })
    expect(useSession.getState().events).toHaveLength(0)
    expect(useSession.getState().t0).toBeNull()

    clock = 12_000
    useStory.getState().begin()
    const s = useSession.getState()
    expect(s.t0).toBe(12_000)
    expect(s.startedAtEpoch).not.toBeNull()
    expect(s.events[0]).toMatchObject({ type: 'story.chapterStarted', t: 0, chapter: 'ch1' })

    clock = 14_500
    emit({ type: 'ui.tap', target: 'home.meter', screen: 'home' })
    expect(useSession.getState().events.at(-1)).toMatchObject({
      type: 'ui.tap',
      t: 2500,
      chapter: 'ch1',
      task: 'T1',
      screen: 'home',
      onPath: true,
    })
    expect(useSession.getState().events.at(-1)).not.toHaveProperty('participantId')
  })

  it('records whole milliseconds, so summaries and the export hold integers', () => {
    clock = 10_000.3
    useSession.getState().start(META)
    useStory.getState().begin()
    clock = 12_345.6789
    useSession.getState().attempt('late-whose', 'Sam · bathroom', true)
    useSession.getState().addNote('fine')
    for (const id of ['c1-late', 'c1-today', 'c1-overall']) useStory.getState().cross(id)
    const s = useSession.getState()
    expect(s.events.every((e) => Number.isInteger(e.t))).toBe(true)
    expect(s.attempts[0].atMs).toBe(2345)
    expect(s.notes[0].atMs).toBe(2345)
    const t1 = s.tracker.summaries()[0]
    expect(t1.timeMs).toBe(2345)
    expect(Number.isInteger(t1.timeMs)).toBe(true)
  })

  it('records quiz attempts and notes at session time on the current task', () => {
    useSession.getState().start(META)
    useStory.getState().begin()
    clock = 13_000
    useSession.getState().attempt('late-whose', 'Maya · trash', false)
    useSession.getState().addNote('reads the meter first')
    useSession.getState().addNote('   ')
    expect(useSession.getState().attempts).toEqual([
      { quizId: 'late-whose', answer: 'Maya · trash', correct: false, atMs: 3000 },
    ])
    expect(useSession.getState().notes).toEqual([{ atMs: 3000, taskId: 'T1', text: 'reads the meter first' }])
  })

  it('Skip in chapter 2 while A1 and T2 overlap crosses only T2 (Review Focus 5)', () => {
    useSession.getState().start(META)
    useStory.getState().begin()
    useStory.getState().jumpTo(1)
    clock = 16_000
    useApp.getState().showNotification(TRASH)

    useSession.getState().skip()

    const { crossed } = useStory.getState()
    expect(crossed).toEqual({ 'c2-bins': 'skipped', 'c2-reminder': 'skipped' })
    const summaries = useSession.getState().tracker.summaries()
    expect(summaries.find((t) => t.id === 'T2')?.outcome).toBe('skipped')
    expect(summaries.find((t) => t.id === 'A1')?.outcome).toBe('incomplete')
  })

  it('Assisted marks the current task', () => {
    useSession.getState().start(META)
    useStory.getState().begin()
    useSession.getState().assist()
    expect(useSession.getState().assisted).toEqual(['T1'])
    for (const id of ['c1-late', 'c1-today', 'c1-overall']) useStory.getState().cross(id)
    expect(useSession.getState().tracker.summaries()[0].outcome).toBe('assisted')
  })

  it('moves through survey, thanks and wrap-up, and resets to setup', () => {
    useSession.getState().start(META)
    useSession.getState().finishStory()
    expect(useSession.getState().phase).toBe('survey')
    useSession.getState().finishSurvey()
    expect(useSession.getState().phase).toBe('thanks')
    expect(useSession.getState().endedAtEpoch).not.toBeNull()
    useSession.getState().openWrapUp()
    expect(useSession.getState().phase).toBe('wrapup')
    useSession.getState().resetAll()
    expect(useSession.getState()).toMatchObject({ phase: 'setup', meta: null, events: [] })
  })
})
