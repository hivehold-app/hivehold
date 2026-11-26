import type { BusEvent, LogSource, ScreenId } from '@/events/types'
import { CHAPTERS } from '@/story/chapters'
import { TASKS, TASK_ORDER, isOnPath, type TaskId } from './tasks'

// Attributes bus events to study tasks and sums them up per task (spec §8.1).
// Pure bookkeeping: the caller feeds it events with a time and the current screen.

export type LoggedEvent = BusEvent & {
  t: number
  chapter: string | null
  task: TaskId | null
  screen: ScreenId
  onPath?: boolean
}

export type TaskSummary = {
  id: TaskId
  rq: string[]
  requirement: 'A' | 'B' | 'C'
  startedAtMs: number | null
  endedAtMs: number | null
  timeMs: number | null
  optimalTaps: number
  observedTaps: number
  onPathTaps: number
  offPathTaps: number
  deadTaps: number
  lockedTaps: number
  offPathScreens: ScreenId[]
  outcome: 'completed' | 'assisted' | 'skipped' | 'incomplete'
  extras?: { timeToFirstReactMs: number | null; logSource: LogSource | null; bannerShownCount: number; snoozed: boolean }
}

type TaskRecord = {
  startedAtMs: number | null
  endedAtMs: number | null
  onPathTaps: number
  offPathTaps: number
  deadTaps: number
  lockedTaps: number
  offPathScreens: ScreenId[]
  crossed: string[]
  anySkipped: boolean
  assistedAtMs: number | null
  skipped: boolean
}

type T2Record = {
  firstShownAtMs: number | null
  firstReactAtMs: number | null
  bannerShownCount: number
  snoozed: boolean
  logSource: LogSource | null
  loggedAtMs: number | null
}

type State = {
  chapter: string | null
  tasks: Record<TaskId, TaskRecord>
  t2: T2Record
}

// Every item of a task, whichever mode resolved it: the tracker only runs in Test mode,
// where every quiz is on the page.
const ITEMS_BY_TASK = Object.fromEntries(
  TASK_ORDER.map((id) => [id, CHAPTERS.flatMap((ch) => ch.items).filter((i) => i.taskId === id).map((i) => i.id)]),
) as Record<TaskId, string[]>

const isTaskId = (id: string): id is TaskId => id in TASKS

// T2's "first reaction" is any tap on the trash, from the banner or a chore row.
const isTrashReaction = (target: string) => target.startsWith('banner.trash.') || /^[^.]+\.chore\.trash\./.test(target)

const freshTask = (): TaskRecord => ({
  startedAtMs: null,
  endedAtMs: null,
  onPathTaps: 0,
  offPathTaps: 0,
  deadTaps: 0,
  lockedTaps: 0,
  offPathScreens: [],
  crossed: [],
  anySkipped: false,
  assistedAtMs: null,
  skipped: false,
})

const freshState = (): State => ({
  chapter: null,
  tasks: Object.fromEntries(TASK_ORDER.map((id) => [id, freshTask()])) as Record<TaskId, TaskRecord>,
  t2: { firstShownAtMs: null, firstReactAtMs: null, bannerShownCount: 0, snoozed: false, logSource: null, loggedAtMs: null },
})

export function createTracker() {
  let s = freshState()
  // The app emits ui.tap, then (maybe after other events) locked.tapped for the same tap.
  // Remember the last tap so the locked one can be turned off-path rather than counted twice.
  let lastTap: { target: string; logged: LoggedEvent; task: TaskId; onPath: boolean } | null = null

  const isActive = (id: TaskId) => s.tasks[id].startedAtMs !== null && s.tasks[id].endedAtMs === null

  // Active tasks, most recently started first.
  const active = (): TaskId[] =>
    TASK_ORDER.filter(isActive).sort((a, b) => s.tasks[b].startedAtMs! - s.tasks[a].startedAtMs!)

  // The most recently started active task. With none active, fall back to the first task
  // of this chapter that hasn't ended and still has open items, so the facilitator can
  // still skip or assist T2 when the trash was logged before its banner ever showed.
  const currentTask = (): TaskId | null =>
    active()[0] ??
    TASK_ORDER.find(
      (id) =>
        TASKS[id].chapterId === s.chapter &&
        s.tasks[id].endedAtMs === null &&
        ITEMS_BY_TASK[id].some((i) => !s.tasks[id].crossed.includes(i)),
    ) ??
    null

  const start = (id: TaskId, t: number) => {
    if (s.tasks[id].startedAtMs === null) s.tasks[id].startedAtMs = t
  }

  // Skip or Assist on a task that never started (T2 before its banner) starts it then,
  // so it ends skipped or assisted rather than incomplete. Trash logged before the
  // banner is left alone: the chapter's end gives T2 its zero-length time.
  const startUnstarted = (id: TaskId, t: number) => {
    if (id === 'T2' && s.t2.loggedAtMs !== null) return
    start(id, t)
  }

  // On-path for one active task → that task; several → the most recent of those;
  // none → the most recent active task, off-path.
  const attribute = (e: BusEvent): { task: TaskId | null; onPath: boolean } => {
    const tasks = active()
    const on = tasks.find((id) => isOnPath(TASKS[id], e))
    return on ? { task: on, onPath: true } : { task: tasks[0] ?? null, onPath: false }
  }

  const cross = (taskId: TaskId, itemId: string, how: 'done' | 'skipped', t: number) => {
    const rec = s.tasks[taskId]
    if (!rec.crossed.includes(itemId)) rec.crossed.push(itemId)
    if (how === 'skipped') rec.anySkipped = true
    const all = ITEMS_BY_TASK[taskId].every((i) => rec.crossed.includes(i))
    if (all && rec.startedAtMs !== null && rec.endedAtMs === null) rec.endedAtMs = t
  }

  const endChapter = (chapterId: string) => {
    // Trash logged before the banner ever showed: T2 never started, so it took no time.
    const t2 = s.tasks.T2
    if (chapterId === TASKS.T2.chapterId && t2.startedAtMs === null && s.t2.loggedAtMs !== null) {
      t2.startedAtMs = s.t2.loggedAtMs
      t2.endedAtMs = s.t2.loggedAtMs
    }
  }

  function handle(e: BusEvent, t: number, screen: ScreenId): LoggedEvent {
    switch (e.type) {
      case 'story.chapterStarted':
        s.chapter = e.chapterId
        for (const id of TASK_ORDER) {
          if (TASKS[id].chapterId === e.chapterId && !TASKS[id].startOn) start(id, t)
        }
        break
      case 'story.chapterEnded':
        endChapter(e.chapterId)
        break
      case 'notification.shown':
        if (e.id === 'trash') {
          s.t2.bannerShownCount++
          if (s.t2.firstShownAtMs === null) s.t2.firstShownAtMs = t
        }
        break
      case 'notification.action':
        if (e.action === 'snooze') s.t2.snoozed = true
        break
      case 'chore.logged':
        if (e.choreId === 'trash' && s.t2.logSource === null) {
          s.t2.logSource = e.source
          s.t2.loggedAtMs = t
        }
        break
    }
    for (const id of TASK_ORDER) {
      const startOn = TASKS[id].startOn
      if (startOn && TASKS[id].chapterId === s.chapter && startOn(e)) start(id, t)
    }

    const base = { t, chapter: s.chapter, screen }
    switch (e.type) {
      case 'ui.tap': {
        const { task, onPath } = attribute(e)
        const logged: LoggedEvent = { ...e, ...base, task, onPath }
        if (task) {
          s.tasks[task][onPath ? 'onPathTaps' : 'offPathTaps']++
          lastTap = { target: e.target, logged, task, onPath }
        } else lastTap = null
        if (s.t2.firstShownAtMs !== null && s.t2.firstReactAtMs === null && isTrashReaction(e.target)) {
          s.t2.firstReactAtMs = t
        }
        return logged
      }
      case 'ui.deadTap': {
        const task = currentTask()
        if (task) {
          s.tasks[task].deadTaps++
          s.tasks[task].offPathTaps++
        }
        return { ...e, ...base, task, onPath: false }
      }
      case 'locked.tapped': {
        const prev = lastTap?.target === e.target ? lastTap : null
        lastTap = null
        const task = prev ? prev.task : currentTask()
        if (prev?.onPath) {
          s.tasks[prev.task].onPathTaps--
          s.tasks[prev.task].offPathTaps++
          prev.logged.onPath = false
        }
        if (task) s.tasks[task].lockedTaps++
        return { ...e, ...base, task, onPath: false }
      }
      case 'screen.opened':
      case 'tab.selected': {
        const { task, onPath } = attribute(e)
        if (task && !onPath && e.type === 'screen.opened') s.tasks[task].offPathScreens.push(e.screen)
        return { ...e, ...base, task, onPath }
      }
      case 'story.itemCrossed': {
        const task = isTaskId(e.taskId) ? e.taskId : null
        if (task) cross(task, e.itemId, e.how, t)
        return { ...e, ...base, task }
      }
      default:
        return { ...e, ...base, task: currentTask() }
    }
  }

  function summaries(): TaskSummary[] {
    return TASK_ORDER.map((id) => {
      const def = TASKS[id]
      const rec = s.tasks[id]
      const done = rec.endedAtMs !== null
      const summary: TaskSummary = {
        id,
        rq: def.rq,
        requirement: def.requirement,
        startedAtMs: rec.startedAtMs,
        endedAtMs: rec.endedAtMs,
        timeMs: done && rec.startedAtMs !== null ? rec.endedAtMs! - rec.startedAtMs : null,
        optimalTaps: def.optimalTaps,
        observedTaps: rec.onPathTaps + rec.offPathTaps,
        onPathTaps: rec.onPathTaps,
        offPathTaps: rec.offPathTaps,
        deadTaps: rec.deadTaps,
        lockedTaps: rec.lockedTaps,
        offPathScreens: [...rec.offPathScreens],
        outcome: !done
          ? 'incomplete'
          : rec.anySkipped || rec.skipped
            ? 'skipped'
            : rec.assistedAtMs !== null
              ? 'assisted'
              : 'completed',
      }
      if (id === 'T2') {
        const { firstShownAtMs, firstReactAtMs } = s.t2
        summary.extras = {
          timeToFirstReactMs: firstShownAtMs !== null && firstReactAtMs !== null ? firstReactAtMs - firstShownAtMs : null,
          logSource: s.t2.logSource,
          bannerShownCount: s.t2.bannerShownCount,
          snoozed: s.t2.snoozed,
        }
      }
      return summary
    })
  }

  return {
    handle,
    currentTask,
    markAssisted(t: number) {
      const id = currentTask()
      if (!id) return
      startUnstarted(id, t)
      if (s.tasks[id].assistedAtMs === null) s.tasks[id].assistedAtMs = t
    },
    // Marks the current task skipped; the caller crosses its items as skipped.
    markSkipped(t: number): TaskId | null {
      const id = currentTask()
      if (!id) return null
      startUnstarted(id, t)
      s.tasks[id].skipped = true
      return id
    },
    summaries,
    snapshot: (): unknown => structuredClone(s),
    restore(snap: unknown) {
      s = structuredClone(snap as State)
      lastTap = null
    },
  }
}
