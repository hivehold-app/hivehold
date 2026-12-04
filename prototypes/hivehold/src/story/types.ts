import type { AppState } from '@/app/store'
import type { Clock } from '@/app/types'
import type { BusEvent } from '@/events/types'

export type Mode = 'present' | 'test'

export type ActionItem = {
  kind: 'action'
  id: string
  text: string
  taskId: string
  hint?: string // one label-free line for Present mode when the player is stuck
  done: (e: BusEvent) => boolean
  hiddenUntil?: (e: BusEvent) => boolean
  after?: string // id of an item that must be crossed first
  hiddenWhileBlocked?: boolean // stay off the pad until `after` is crossed, not just inert
  // Goal already met in app state at chapter start (e.g. done in an earlier chapter).
  satisfied?: (app: AppState) => boolean
}

// Quiz content lives in test/, keyed by quizId, so Present mode never bundles it.
export type QuizItem = {
  kind: 'quiz'
  id: string
  text: string
  taskId: string
  quizId: string
  hiddenUntil?: (e: BusEvent) => boolean
  after?: string
  presentAlt?: Omit<ActionItem, 'kind' | 'id' | 'text' | 'taskId'> & { text?: string }
}

export type Item = ActionItem | QuizItem

export type Chapter = {
  id: 'ch1' | 'ch2' | 'ch3' | 'ch4'
  taskIds: string[]
  title: string
  situation: string
  clock: Clock
  enter?: (mode: Mode) => (() => void) | void // returns its cleanup, run when the chapter ends
  locks?: string[] // tap-id patterns locked while this chapter is open (spec §6.4)
  // Present mode's free roam keeps only these: guards against making a later page impossible.
  presentLocks?: string[]
  items: Item[]
}
