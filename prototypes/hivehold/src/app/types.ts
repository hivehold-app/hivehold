import type { Day, PersonId, ScreenId } from '@/events/types'

// Id types live with the events so the bus and the app share one vocabulary.
export type { Day, LogSource, PersonId, ScreenId, SheetId, TabId } from '@/events/types'

export type Person = {
  id: PersonId
  name: string
  initial: string
  color: string
  streak: number
  availability: Partial<Record<Day, 'free' | 'busy' | 'away'>>
}

export type Chore = {
  id: string
  name: string
  owner: PersonId
  day: Day
  dueTime?: string
  doneAt?: Clock
  coveredFor?: PersonId
}

// time is "H:MM" 24h, e.g. "18:40"; the status bar displays it as 12h.
export type Clock = { day: Day; time: string }

export type Screen = { id: ScreenId; choreId?: string }

export type Notification = {
  id: string
  kind: 'trash' | 'swap-accepted' | 'swap-declined'
  title: string
  body: string
  actions: ('log' | 'snooze' | 'swap')[]
  collapsed: boolean
}

export type LogbookRow = { id: string; who: PersonId; what: string; when: string; onBehalfOf?: PersonId }

export type QueenMood = 'neutral' | 'cheerful' | 'proud' | 'concerned' | 'sleepy'

export type ChoreStatus = 'done' | 'late' | 'today' | 'upcoming'
