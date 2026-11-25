import { describe, expect, it } from 'vitest'
import type { BusEvent } from '@/events/types'
import { TASKS, TASK_ORDER, isOnPath, matchesTarget } from '@/test/tasks'

const tap = (target: string): BusEvent => ({ type: 'ui.tap', target, screen: 'home' })

describe('matchesTarget', () => {
  it('treats a trailing * as a prefix', () => {
    expect(matchesTarget('add.*', 'add.day.Thu')).toBe(true)
    expect(matchesTarget('banner.swap-*', 'banner.swap-accepted-1.open')).toBe(true)
    expect(matchesTarget('home.*', 'hive.add')).toBe(false)
  })

  it('matches anything else exactly', () => {
    expect(matchesTarget('tab.hive', 'tab.home')).toBe(false)
    expect(matchesTarget('tab.hive', 'tab.hive')).toBe(true)
    expect(matchesTarget('tab.hive', 'tab.hive.x')).toBe(false)
  })
})

describe('TASKS', () => {
  it('runs in study order', () => {
    expect(TASK_ORDER).toEqual(['T1', 'A1', 'T2', 'T3', 'T4'])
    expect(TASK_ORDER.map((id) => TASKS[id].id)).toEqual(TASK_ORDER)
  })

  it('records the research questions and requirements', () => {
    expect(TASKS.A1.rq).toEqual([])
    expect(TASKS.T4.rq).toEqual(['RQ1', 'RQ2'])
    expect(TASK_ORDER.map((id) => TASKS[id].requirement)).toEqual(['A', 'B', 'B', 'C', 'A'])
    expect(TASK_ORDER.map((id) => TASKS[id].optimalTaps)).toEqual([0, 4, 1, 4, 1])
  })

  it('starts T2 on the trash reminder and the others on chapter start', () => {
    const start = TASKS.T2.startOn!
    expect(start({ type: 'notification.shown', id: 'trash' })).toBe(true)
    expect(start({ type: 'notification.shown', id: 'swap-accepted-1' })).toBe(false)
    expect(start({ type: 'story.chapterStarted', chapterId: 'ch2' })).toBe(false)
    for (const id of ['T1', 'A1', 'T3', 'T4'] as const) expect(TASKS[id].startOn).toBeUndefined()
  })
})

describe('isOnPath', () => {
  it('keeps T3 on the swap with Jordan', () => {
    expect(isOnPath(TASKS.T3, tap('swap.person.jordan'))).toBe(true)
    expect(isOnPath(TASKS.T3, tap('swap.person.sam'))).toBe(false)
    expect(isOnPath(TASKS.T3, tap('home.chore.vacuum.open'))).toBe(true)
  })

  it('counts the accepted banner on-path for T3 and the declined one off', () => {
    expect(isOnPath(TASKS.T3, tap('banner.swap-accepted-1.open'))).toBe(true)
    expect(isOnPath(TASKS.T3, tap('banner.swap-declined-1.open'))).toBe(false)
  })

  it('keeps T2 on the trash', () => {
    expect(isOnPath(TASKS.T2, tap('banner.trash.log'))).toBe(true)
    expect(isOnPath(TASKS.T2, tap('home.chore.trash.check'))).toBe(true)
    expect(isOnPath(TASKS.T2, tap('tab.calendar'))).toBe(false)
  })

  it('counts dead and locked taps as off-path', () => {
    for (const id of TASK_ORDER) {
      expect(isOnPath(TASKS[id], { type: 'ui.deadTap', screen: 'home', x: 10, y: 10 })).toBe(false)
      expect(isOnPath(TASKS[id], { type: 'locked.tapped', target: 'home.add' })).toBe(false)
    }
  })

  it('checks screen and tab events against the task screens', () => {
    expect(isOnPath(TASKS.T4, { type: 'tab.selected', tab: 'hive' })).toBe(true)
    expect(isOnPath(TASKS.T2, { type: 'tab.selected', tab: 'hive' })).toBe(false)
    expect(isOnPath(TASKS.T3, { type: 'screen.opened', screen: 'chore', via: 'push', choreId: 'vacuum' })).toBe(true)
    expect(isOnPath(TASKS.A1, { type: 'screen.opened', screen: 'calendar', via: 'tab' })).toBe(false)
  })

  it('treats other events as not tap-like', () => {
    expect(isOnPath(TASKS.T2, { type: 'notification.shown', id: 'trash' })).toBe(false)
    expect(isOnPath(TASKS.T1, { type: 'story.chapterStarted', chapterId: 'ch1' })).toBe(false)
  })
})
