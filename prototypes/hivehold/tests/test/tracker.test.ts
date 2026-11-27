import { describe, expect, it } from 'vitest'
import type { BusEvent, ScreenId } from '@/events/types'
import { createTracker, type TaskSummary } from '@/test/tracker'
import type { TaskId } from '@/test/tasks'

type Tracker = ReturnType<typeof createTracker>

const tap = (target: string, screen: ScreenId = 'home'): BusEvent => ({ type: 'ui.tap', target, screen })
const started = (chapterId: string): BusEvent => ({ type: 'story.chapterStarted', chapterId })
const ended = (chapterId: string): BusEvent => ({ type: 'story.chapterEnded', chapterId })
const crossed = (itemId: string, taskId: string, how: 'done' | 'skipped' = 'done'): BusEvent => ({
  type: 'story.itemCrossed',
  itemId,
  taskId,
  how,
})
const trashShown: BusEvent = { type: 'notification.shown', id: 'trash' }

const summary = (tr: Tracker, id: TaskId): TaskSummary => tr.summaries().find((s) => s.id === id)!

const crossCh2 = (tr: Tracker, t: number) => {
  tr.handle(crossed('c2-plants', 'A1'), t, 'home')
  tr.handle(crossed('c2-bins', 'T2'), t + 100, 'home')
  tr.handle(crossed('c2-reminder', 'T2'), t + 200, 'home')
  tr.handle(ended('ch2'), t + 300, 'home')
}

describe('createTracker', () => {
  it('attributes overlapping chapter 2 taps to A1 and T2', () => {
    const tr = createTracker()
    expect(tr.handle(tap('home.add'), 500, 'home').task).toBeNull()
    tr.handle(started('ch2'), 0, 'home')
    expect(tr.handle(tap('home.add'), 1000, 'home')).toMatchObject({ task: 'A1', onPath: true, chapter: 'ch2' })
    tr.handle(trashShown, 6000, 'home')
    expect(tr.currentTask()).toBe('T2')
    expect(tr.handle(tap('banner.trash.log'), 9000, 'home')).toMatchObject({ task: 'T2', onPath: true })
    expect(tr.handle(tap('add.day.Thu'), 10000, 'home')).toMatchObject({ task: 'A1', onPath: true })
    expect(tr.handle(tap('tab.calendar'), 11000, 'home')).toMatchObject({ task: 'T2', onPath: false })
    tr.handle({ type: 'screen.opened', screen: 'calendar', via: 'tab' }, 11000, 'calendar')
    tr.handle({ type: 'chore.logged', choreId: 'trash', source: 'banner', onTime: true }, 9000, 'home')
    crossCh2(tr, 12000)

    const t2 = summary(tr, 'T2')
    expect(t2).toMatchObject({
      startedAtMs: 6000,
      endedAtMs: 12200,
      timeMs: 6200,
      observedTaps: 2,
      onPathTaps: 1,
      offPathTaps: 1,
      offPathScreens: ['calendar'],
      outcome: 'completed',
    })
    expect(t2.extras).toEqual({ timeToFirstReactMs: 3000, logSource: 'banner', bannerShownCount: 1, snoozed: false })
    const a1 = summary(tr, 'A1')
    expect(a1).toMatchObject({ startedAtMs: 0, endedAtMs: 12000, onPathTaps: 2, offPathTaps: 0, outcome: 'completed' })
    expect(a1.extras).toBeUndefined()
  })

  it('completes T2 at zero time when the trash is logged before the banner (Review Focus 1)', () => {
    const tr = createTracker()
    tr.handle(started('ch2'), 0, 'home')
    tr.handle(tap('home.chore.trash.check'), 2000, 'home')
    tr.handle({ type: 'chore.logged', choreId: 'trash', source: 'home', onTime: true }, 2000, 'home')
    crossCh2(tr, 3000)

    const t2 = summary(tr, 'T2')
    expect(t2).toMatchObject({ startedAtMs: 2000, timeMs: 0, outcome: 'completed' })
    expect(t2.extras).toEqual({ timeToFirstReactMs: null, logSource: 'home', bannerShownCount: 0, snoozed: false })
  })

  it('counts a swap offered to Sam first as off-path for T3 (Review Focus 2)', () => {
    const tr = createTracker()
    tr.handle(started('ch3'), 0, 'home')
    tr.handle(tap('home.chore.vacuum.open'), 100, 'home')
    tr.handle(tap('chore.vacuum.swap'), 200, 'chore')
    expect(tr.handle(tap('swap.person.sam'), 300, 'chore').onPath).toBe(false)
    tr.handle(tap('swap.send'), 400, 'chore')
    tr.handle(tap('banner.swap-declined-1.open'), 3500, 'home')
    expect(tr.handle(tap('swap.person.jordan'), 4000, 'chore').onPath).toBe(true)

    const t3 = summary(tr, 'T3')
    expect(t3.offPathTaps).toBe(2)
    expect(t3.onPathTaps).toBe(4)
    expect(t3.observedTaps).toBe(6)
  })

  it('skips only the most recently started task during the overlap (Review Focus 5)', () => {
    const tr = createTracker()
    tr.handle(started('ch2'), 0, 'home')
    tr.handle(trashShown, 1000, 'home')
    expect(tr.markSkipped(1050)).toBe('T2')
    tr.handle(crossed('c2-bins', 'T2', 'skipped'), 1100, 'home')
    tr.handle(crossed('c2-reminder', 'T2', 'skipped'), 1100, 'home')
    expect(tr.currentTask()).toBe('A1')
    expect(summary(tr, 'A1').outcome).toBe('incomplete')
    tr.handle(crossed('c2-plants', 'A1'), 5000, 'home')
    expect(summary(tr, 'T2').outcome).toBe('skipped')
    expect(summary(tr, 'A1').outcome).toBe('completed')
  })

  describe('when the trash is logged before the banner and A1 is done', () => {
    const setUp = () => {
      const tr = createTracker()
      tr.handle(started('ch2'), 0, 'home')
      tr.handle({ type: 'chore.logged', choreId: 'trash', source: 'home', onTime: true }, 2000, 'home')
      tr.handle(crossed('c2-bins', 'T2'), 2100, 'home')
      tr.handle(crossed('c2-plants', 'A1'), 4000, 'home')
      return tr
    }

    it('lets the facilitator skip the unstarted T2', () => {
      const tr = setUp()
      expect(tr.currentTask()).toBe('T2')
      expect(tr.markSkipped(4800)).toBe('T2')
      tr.handle(crossed('c2-reminder', 'T2', 'skipped'), 5000, 'home')
      tr.handle(ended('ch2'), 5100, 'home')
      const t2 = summary(tr, 'T2')
      expect(t2).toMatchObject({ startedAtMs: 2000, timeMs: 0, outcome: 'skipped' })
      expect(t2.extras).toEqual({ timeToFirstReactMs: null, logSource: 'home', bannerShownCount: 0, snoozed: false })
      expect(summary(tr, 'A1').outcome).toBe('completed')
    })

    it('lets the facilitator assist the unstarted T2', () => {
      const tr = setUp()
      tr.markAssisted(4500)
      tr.handle(crossed('c2-reminder', 'T2'), 5000, 'home')
      tr.handle(ended('ch2'), 5100, 'home')
      expect(summary(tr, 'T2')).toMatchObject({ timeMs: 0, outcome: 'assisted' })
      expect(summary(tr, 'A1').outcome).toBe('completed')
      expect(tr.currentTask()).toBeNull()
    })
  })

  describe('when A1 is done before the trash banner ever shows', () => {
    const setUp = () => {
      const tr = createTracker()
      tr.handle(started('ch2'), 0, 'home')
      tr.handle(crossed('c2-plants', 'A1'), 4000, 'home')
      return tr
    }

    it('starts T2 when the facilitator skips it, so it ends skipped', () => {
      const tr = setUp()
      expect(tr.currentTask()).toBe('T2')
      expect(tr.markSkipped(6000)).toBe('T2')
      tr.handle(crossed('c2-bins', 'T2', 'skipped'), 6000, 'home')
      tr.handle(crossed('c2-reminder', 'T2', 'skipped'), 6000, 'home')
      expect(summary(tr, 'T2')).toMatchObject({ startedAtMs: 6000, endedAtMs: 6000, timeMs: 0, outcome: 'skipped' })
    })

    it('starts T2 when the facilitator marks it assisted', () => {
      const tr = setUp()
      tr.markAssisted(6000)
      expect(summary(tr, 'T2').startedAtMs).toBe(6000)
      tr.handle({ type: 'chore.logged', choreId: 'trash', source: 'home', onTime: true }, 9000, 'home')
      tr.handle(crossed('c2-bins', 'T2'), 9000, 'home')
      tr.handle(crossed('c2-reminder', 'T2'), 12000, 'home')
      expect(summary(tr, 'T2')).toMatchObject({ startedAtMs: 6000, timeMs: 6000, outcome: 'assisted' })
    })
  })

  it('marks the current task assisted', () => {
    const tr = createTracker()
    tr.handle(started('ch1'), 0, 'home')
    tr.markAssisted(500)
    for (const id of ['c1-late', 'c1-whose', 'c1-today', 'c1-overall']) tr.handle(crossed(id, 'T1'), 1000, 'home')
    expect(summary(tr, 'T1').outcome).toBe('assisted')
    expect(summary(tr, 'T3').outcome).toBe('incomplete')
  })

  it('counts a locked tap once, off-path, and in lockedTaps', () => {
    const tr = createTracker()
    tr.handle(started('ch2'), 0, 'home')
    tr.handle(trashShown, 100, 'home')
    const logged = tr.handle(tap('banner.trash.swap'), 200, 'home')
    tr.handle({ type: 'notification.action', id: 'trash', action: 'swap' }, 200, 'home')
    expect(tr.handle({ type: 'locked.tapped', target: 'banner.trash.swap' }, 200, 'home')).toMatchObject({ task: 'T2' })
    expect(logged.onPath).toBe(false)
    expect(summary(tr, 'T2')).toMatchObject({ observedTaps: 1, onPathTaps: 0, offPathTaps: 1, lockedTaps: 1 })
  })

  it('counts dead taps as observed and off-path, and records snoozes', () => {
    const tr = createTracker()
    tr.handle(started('ch2'), 0, 'home')
    tr.handle(trashShown, 100, 'home')
    tr.handle({ type: 'ui.deadTap', screen: 'home', x: 10, y: 20 }, 200, 'home')
    tr.handle({ type: 'notification.action', id: 'trash', action: 'snooze' }, 300, 'home')
    tr.handle(trashShown, 400, 'home')
    const t2 = summary(tr, 'T2')
    expect(t2).toMatchObject({ observedTaps: 1, deadTaps: 1, offPathTaps: 1, onPathTaps: 0 })
    expect(t2.extras).toMatchObject({ bannerShownCount: 2, snoozed: true })
  })

  it('round-trips through snapshot and restore', () => {
    const tr = createTracker()
    tr.handle(started('ch2'), 0, 'home')
    tr.handle(tap('home.add'), 1000, 'home')
    tr.handle(trashShown, 2000, 'home')
    const copy = createTracker()
    copy.restore(JSON.parse(JSON.stringify(tr.snapshot())))
    expect(copy.summaries()).toEqual(tr.summaries())
    expect(copy.currentTask()).toBe('T2')
  })
})
