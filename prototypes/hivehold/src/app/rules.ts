import type { Chore, ChoreStatus, Clock, Day } from './types'

export const HEALTH_START = 68
export const HEALTH_LOG_ON_TIME = 6
export const HEALTH_SWAP_ACCEPTED = 2
export const HEALTH_MAX = 100

// How long a housemate takes to answer a swap request.
export const SWAP_REPLY_MS = 3000

const DAYS: Day[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function healthBand(h: number): 'Thriving' | 'Buzzing' | 'Drowsy' | 'Wilting' {
  if (h >= 80) return 'Thriving'
  if (h >= 60) return 'Buzzing'
  if (h >= 40) return 'Drowsy'
  return 'Wilting'
}

export function dayIndex(d: Day): number {
  return DAYS.indexOf(d)
}

// "H:MM" → minutes since midnight, so "9:30" sorts before "18:40".
function minutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

// A chore is due by its dueTime on its day, or by end of day when it has none.
export function isOnTime(c: Chore, now: Clock): boolean {
  const diff = dayIndex(now.day) - dayIndex(c.day)
  if (diff !== 0) return diff < 0
  return c.dueTime === undefined || minutes(now.time) <= minutes(c.dueTime)
}

export function choreStatus(c: Chore, now: Clock): ChoreStatus {
  if (c.doneAt) return 'done'
  if (!isOnTime(c, now)) return 'late'
  return c.day === now.day ? 'today' : 'upcoming'
}

// Whole days past the due day; a chore late on its own day counts as 1.
export function lateDays(c: Chore, now: Clock): number {
  if (choreStatus(c, now) !== 'late') return 0
  return Math.max(1, dayIndex(now.day) - dayIndex(c.day))
}
