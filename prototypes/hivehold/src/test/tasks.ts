import type { BusEvent, ScreenId } from '@/events/types'

// The study tasks as routes: which taps and screens count as on the optimal path.
// A task without startOn starts when its chapter starts.

export type TaskId = 'T1' | 'A1' | 'T2' | 'T3' | 'T4'

export type TaskDef = {
  id: TaskId
  rq: string[]
  requirement: 'A' | 'B' | 'C'
  chapterId: string
  optimalTaps: number
  targets: string[]
  screens: ScreenId[]
  startOn?: (e: BusEvent) => boolean
}

export const TASKS: Record<TaskId, TaskDef> = {
  T1: {
    id: 'T1',
    rq: ['RQ1'],
    requirement: 'A',
    chapterId: 'ch1',
    optimalTaps: 0,
    targets: ['home.*', 'tab.home', 'chore.back', 'hive.meter'],
    screens: ['home', 'chore'],
  },
  A1: {
    id: 'A1',
    rq: [],
    requirement: 'B',
    chapterId: 'ch2',
    optimalTaps: 4,
    targets: ['home.add', 'hive.add', 'add.*'],
    screens: ['home', 'hive'],
  },
  T2: {
    id: 'T2',
    rq: ['RQ2'],
    requirement: 'B',
    chapterId: 'ch2',
    optimalTaps: 1,
    targets: ['banner.trash.*', 'home.chore.trash.*', 'hive.chore.trash.*', 'chore.trash.*', 'chore.back'],
    screens: ['home', 'chore'],
    startOn: (e) => e.type === 'notification.shown' && e.id === 'trash',
  },
  T3: {
    id: 'T3',
    rq: ['RQ3'],
    requirement: 'C',
    chapterId: 'ch3',
    optimalTaps: 4,
    targets: [
      'home.chore.vacuum.open',
      'hive.chore.vacuum.open',
      'chore.vacuum.swap',
      'swap.person.jordan',
      'swap.offer.*',
      'swap.send',
      'banner.swap-accepted-*',
      'chore.back',
    ],
    screens: ['home', 'hive', 'chore'],
  },
  T4: {
    id: 'T4',
    rq: ['RQ1', 'RQ2'],
    requirement: 'A',
    chapterId: 'ch4',
    optimalTaps: 1,
    targets: ['tab.hive', 'hive.*', 'tab.home', 'home.*', 'chore.back'],
    screens: ['hive', 'home', 'chore'],
  },
}

export const TASK_ORDER: TaskId[] = ['T1', 'A1', 'T2', 'T3', 'T4']

// A trailing '*' matches any target with that prefix; anything else must match exactly.
// (Not the same rule as app/locks.ts, whose '*' stands for one whole segment.)
export function matchesTarget(pattern: string, target: string): boolean {
  return pattern.endsWith('*') ? target.startsWith(pattern.slice(0, -1)) : pattern === target
}

// Dead and locked taps are always off-path. Events that aren't tap-like return
// false too; the tracker leaves them out of the counts.
export function isOnPath(def: TaskDef, e: BusEvent): boolean {
  switch (e.type) {
    case 'ui.tap':
      return def.targets.some((p) => matchesTarget(p, e.target))
    case 'screen.opened':
      return def.screens.includes(e.screen)
    case 'tab.selected':
      return def.screens.includes(e.tab)
    default:
      return false
  }
}
