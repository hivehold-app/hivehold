// Shared vocabulary for the one-way bus: the app emits AppEvents, the story
// engine emits StoryEvents, and the shell and test layer listen to both.

export type PersonId = 'maya' | 'jordan' | 'sam' | 'priya'
export type Day = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun'
export type TabId = 'home' | 'hive' | 'calendar' | 'logbook' | 'buzz'
export type ScreenId = TabId | 'chore'
export type SheetId = 'add' | 'swap'
export type LogSource = 'banner' | 'home' | 'detail' | 'hive'

export type AppEvent =
  | { type: 'chore.logged'; choreId: string; source: LogSource; onTime: boolean }
  | { type: 'chore.added'; choreId: string; name: string; day: Day; owner: PersonId }
  | { type: 'swap.requested'; choreId: string; to: PersonId; offer: 'dishes' | null }
  | { type: 'swap.accepted'; choreId: string; by: PersonId }
  | { type: 'swap.declined'; choreId: string; by: PersonId }
  | { type: 'notification.shown'; id: string }
  | { type: 'notification.action'; id: string; action: 'log' | 'snooze' | 'swap' }
  | { type: 'notification.dismissed'; id: string }
  | { type: 'sheet.opened' | 'sheet.closed'; id: SheetId }
  | { type: 'screen.opened'; screen: ScreenId; via: 'push' | 'pop' | 'tab'; choreId?: string }
  | { type: 'tab.selected'; tab: TabId }
  | { type: 'locked.tapped'; target: string }
  | { type: 'ui.tap'; target: string; screen: ScreenId }
  | { type: 'ui.deadTap'; screen: ScreenId; x: number; y: number }

export type StoryEvent =
  | { type: 'story.chapterStarted'; chapterId: string }
  | { type: 'story.itemRevealed'; itemId: string }
  | { type: 'story.itemCrossed'; itemId: string; taskId: string; how: 'done' | 'skipped' }
  | { type: 'story.chapterEnded'; chapterId: string }
  | { type: 'story.ended' }

export type BusEvent = AppEvent | StoryEvent
