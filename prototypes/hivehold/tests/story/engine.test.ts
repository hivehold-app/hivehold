import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emit, subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'
import { useApp } from '@/app/store'
import { REMINDER, SWAP_REPLY_MS, triggerTrashReminder } from '@/app/reminders'
import { CHAPTERS } from '@/story/chapters'
import { FLIP_DELAY_MS, FLIP_MS, resolveItems, useStory, visibleItems } from '@/story/engine'

let events: BusEvent[] = []
let unsubscribe: () => void

const story = () => useStory.getState()
const visibleIds = () => visibleItems(story()).map((i) => i.id)
const openChore = (choreId: string) => emit({ type: 'screen.opened', screen: 'chore', via: 'push', choreId })
const trashShown = () => events.filter((e) => e.type === 'notification.shown' && e.id === 'trash').length

beforeEach(() => {
  vi.useFakeTimers()
  useApp.getState().reset()
  events = []
  unsubscribe = subscribe((e) => events.push(e))
})

afterEach(() => {
  story().restart()
  unsubscribe()
  vi.useRealTimers()
})

describe('resolveItems', () => {
  it('turns ch1 quizzes into action items in present mode and keeps them in test mode', () => {
    const present = resolveItems(CHAPTERS[0], 'present')
    const test = resolveItems(CHAPTERS[0], 'test')
    expect(present.map((i) => i.kind)).toEqual(['action', 'action', 'action', 'action'])
    expect(test.map((i) => i.kind)).toEqual(['quiz', 'quiz', 'quiz', 'quiz'])
    expect(present.map((i) => [i.id, i.text])).toEqual(test.map((i) => [i.id, i.text]))
  })

  it('drops quizzes without a present alternative', () => {
    expect(resolveItems(CHAPTERS[2], 'present')).toHaveLength(2)
    expect(resolveItems(CHAPTERS[2], 'test')).toHaveLength(3)
  })
})

describe('story engine', () => {
  it('starts on the cover and begin() opens chapter 1 at 8:15', () => {
    story().init('present')
    expect(story().phase).toBe('cover')
    story().begin()
    expect(story().phase).toBe('chapter')
    expect(story().index).toBe(0)
    expect(useApp.getState().clock).toEqual({ day: 'Wed', time: '8:15' })
    expect(events).toContainEqual({ type: 'story.chapterStarted', chapterId: 'ch1' })
  })

  it('crosses c1-late and c1-whose in present mode when the bathroom chore is opened', () => {
    story().init('present')
    story().begin()
    openChore('bathroom')
    expect(story().crossed).toEqual({ 'c1-late': 'done', 'c1-whose': 'done' })
    expect(events).toContainEqual({ type: 'story.itemCrossed', itemId: 'c1-late', taskId: 'T1', how: 'done' })
  })

  it('still crosses c1-whose from the Hive tab alone in present mode', () => {
    story().init('present')
    story().begin()
    useApp.getState().selectTab('hive')
    expect(story().crossed).toEqual({ 'c1-whose': 'done' })
  })

  it("crosses c1-today in present mode on a tap of the trash's locked check", () => {
    story().init('present')
    story().begin()
    emit({ type: 'ui.tap', target: 'home.chore.trash.check', screen: 'home' })
    expect(story().crossed).toEqual({ 'c1-today': 'done' })
  })

  it('crosses c4-catchup from the calendar, and c4-priya on any of her chores, even a locked calendar row', () => {
    story().init('present')
    story().jumpTo(3)
    useApp.getState().selectTab('calendar')
    expect(story().crossed['c4-catchup']).toBe('done')
    emit({ type: 'ui.tap', target: 'calendar.chore.vacuum', screen: 'calendar' })
    expect(story().crossed['c4-priya']).toBeUndefined()
    emit({ type: 'ui.tap', target: 'calendar.chore.fridge', screen: 'calendar' })
    expect(story().crossed['c4-priya']).toBe('done')
  })

  it("crosses c4-priya when the plants were given to Priya and opened", () => {
    story().init('present')
    useApp.getState().addChore({ name: 'Water plants', day: 'Thu', owner: 'priya' })
    story().jumpTo(3)
    useApp.getState().selectTab('hive')
    const plants = useApp.getState().chores.find((c) => c.name === 'Water plants')!
    useApp.getState().push({ id: 'chore', choreId: plants.id })
    expect(story().crossed['c4-priya']).toBe('done')
  })

  it('keeps the reminder quiz hidden until the trash banner first shows', () => {
    story().init('test')
    story().jumpTo(1)
    expect(visibleIds()).not.toContain('c2-chore')
    vi.advanceTimersByTime(REMINDER.fallbackMs)
    expect(trashShown()).toBe(1)
    expect(visibleIds()).toContain('c2-chore')
    expect(events).toContainEqual({ type: 'story.itemRevealed', itemId: 'c2-chore' })
  })

  it('keeps the log line hidden until the reminder quiz is crossed', () => {
    story().init('test')
    story().jumpTo(1)
    vi.advanceTimersByTime(REMINDER.fallbackMs)
    expect(visibleIds()).not.toContain('c2-bins')
    story().cross('c2-chore')
    expect(visibleIds()).toContain('c2-bins')
    expect(story().crossed['c2-bins']).toBeUndefined()
  })

  it('shows the log line in present mode once the banner is sent (never on a timer)', () => {
    story().init('present')
    story().jumpTo(1)
    expect(visibleIds()).not.toContain('c2-bins')
    vi.advanceTimersByTime(REMINDER.fallbackMs * 5)
    expect(visibleIds()).not.toContain('c2-bins')
    triggerTrashReminder()
    expect(visibleIds()).toContain('c2-bins')
    useApp.getState().logChore('trash', 'banner')
    expect(story().crossed['c2-bins']).toBe('done')
  })

  it('dismisses the trash banner and stops the reminder when ch2 ends on a skip', () => {
    story().init('test')
    story().jumpTo(1)
    vi.advanceTimersByTime(REMINDER.fallbackMs)
    expect(useApp.getState().notifications.map((n) => n.id)).toContain('trash')
    useApp.getState().addChore({ name: 'Water plants', day: 'Thu', owner: 'maya' })
    story().cross('c2-chore', 'skipped')
    story().cross('c2-bins', 'skipped')
    vi.advanceTimersByTime(FLIP_DELAY_MS + FLIP_MS)
    expect(story().index).toBe(2)
    expect(useApp.getState().notifications.map((n) => n.id)).not.toContain('trash')
    const before = trashShown()
    vi.advanceTimersByTime(REMINDER.repeatMs * 3)
    expect(trashShown()).toBe(before)
  })

  it('greets Maya for the time of day at each chapter start', () => {
    story().init('test')
    story().begin()
    expect(useApp.getState().queen.line).toMatch(/^Good morning, Maya!/)
    story().jumpTo(1)
    expect(useApp.getState().queen.line).toMatch(/^Good evening, Maya!/)
    story().jumpTo(3)
    expect(useApp.getState().queen.line).toMatch(/^Good evening, Maya!/)
  })

  it('crosses bins once the quiz is done when trash was logged before any banner', () => {
    story().init('test')
    story().jumpTo(1)
    useApp.getState().logChore('trash', 'home')
    expect(visibleIds()).toContain('c2-chore')
    expect(story().crossed['c2-bins']).toBeUndefined()
    vi.advanceTimersByTime(REMINDER.fallbackMs * 2)
    expect(trashShown()).toBe(0)
    useApp.getState().addChore({ name: 'Water plants', day: 'Thu', owner: 'maya' })
    story().cross('c2-chore')
    expect(story().revealed['c2-bins']).toBe(true)
    expect(story().crossed['c2-bins']).toBe('done')
    vi.advanceTimersByTime(FLIP_DELAY_MS + FLIP_MS)
    expect(story().index).toBe(2)
  })

  it('crosses bins at ch2 start when trash was already logged in ch1', () => {
    story().init('present')
    story().begin()
    useApp.getState().logChore('trash', 'home')
    openChore('bathroom')
    emit({ type: 'screen.opened', screen: 'hive', via: 'tab' })
    openChore('trash')
    emit({ type: 'ui.tap', target: 'home.meter', screen: 'home' })
    vi.advanceTimersByTime(FLIP_DELAY_MS + FLIP_MS)
    expect(story().index).toBe(1)
    expect(story().revealed['c2-bins']).toBe(true)
    expect(story().crossed['c2-bins']).toBe('done')
    useApp.getState().addChore({ name: 'Water plants', day: 'Thu', owner: 'maya' })
    vi.advanceTimersByTime(FLIP_DELAY_MS + FLIP_MS)
    expect(story().index).toBe(2)
  })

  it("crosses both ch3 actions at start when vacuum is already Jordan's", () => {
    story().init('present')
    story().begin()
    useApp.getState().requestSwap('vacuum', 'jordan', null)
    vi.advanceTimersByTime(SWAP_REPLY_MS)
    expect(useApp.getState().chores.find((c) => c.id === 'vacuum')?.owner).toBe('jordan')
    story().jumpTo(2)
    expect(story().crossed).toEqual({ 'c3-cover': 'done', 'c3-through': 'done' })
    vi.advanceTimersByTime(FLIP_DELAY_MS + FLIP_MS)
    expect(story().index).toBe(3)
  })

  it('crosses only the request at ch3 start while a vacuum swap is pending', () => {
    story().init('present')
    useApp.getState().requestSwap('vacuum', 'jordan', null)
    story().jumpTo(2)
    expect(story().crossed).toEqual({ 'c3-cover': 'done' })
  })

  it('ignores a banner log for the bins line until the quiz is crossed', () => {
    story().init('test')
    story().jumpTo(1)
    vi.advanceTimersByTime(REMINDER.fallbackMs)
    useApp.getState().logChore('trash', 'banner')
    expect(story().crossed['c2-bins']).toBeUndefined()
    story().cross('c2-chore')
    expect(story().crossed['c2-bins']).toBe('done')
  })

  it('skip crosses a hidden item, revealing it', () => {
    story().init('test')
    story().jumpTo(1)
    story().cross('c2-chore', 'skipped')
    expect(story().revealed['c2-chore']).toBe(true)
    expect(story().crossed['c2-chore']).toBe('skipped')
  })

  it('advances to chapter 2 after the flip once every ch1 item is crossed', () => {
    story().init('present')
    story().begin()
    openChore('bathroom')
    emit({ type: 'screen.opened', screen: 'hive', via: 'tab' })
    openChore('trash')
    emit({ type: 'ui.tap', target: 'home.meter', screen: 'home' })
    expect(story().phase).toBe('chapter')
    vi.advanceTimersByTime(FLIP_DELAY_MS)
    expect(story().phase).toBe('flipping')
    expect(story().index).toBe(0)
    vi.advanceTimersByTime(FLIP_MS)
    expect(events).toContainEqual({ type: 'story.chapterEnded', chapterId: 'ch1' })
    expect(story().phase).toBe('chapter')
    expect(story().index).toBe(1)
    expect(useApp.getState().clock).toEqual({ day: 'Wed', time: '18:40' })
    expect(story().crossed).toEqual({})
  })

  it('runs the chapter cleanup on jumpTo so the trash reminder stops', () => {
    story().init('present')
    story().jumpTo(1)
    story().jumpTo(2)
    vi.advanceTimersByTime(REMINDER.fallbackMs * 2)
    expect(trashShown()).toBe(0)
    expect(useApp.getState().clock).toEqual({ day: 'Wed', time: '21:05' })
  })

  it('moves to the ending after chapter 4 and emits story.ended', () => {
    story().init('test')
    story().jumpTo(3)
    expect(useApp.getState().clock).toEqual({ day: 'Thu', time: '19:30' })
    emit({ type: 'tab.selected', tab: 'hive' })
    story().cross('c4-priya')
    story().cross('c4-streak')
    story().cross('c4-trend')
    vi.advanceTimersByTime(FLIP_DELAY_MS + FLIP_MS)
    expect(story().phase).toBe('ending')
    expect(events).toContainEqual({ type: 'story.chapterEnded', chapterId: 'ch4' })
    expect(events).toContainEqual({ type: 'story.ended' })
  })

  it('takes the phone back to Home at the ending so the proud Queen line shows', () => {
    story().init('test')
    story().jumpTo(3)
    useApp.getState().selectTab('hive')
    useApp.getState().push({ id: 'chore', choreId: 'bathroom' })
    story().cross('c4-priya')
    story().cross('c4-streak')
    story().cross('c4-trend')
    vi.advanceTimersByTime(FLIP_DELAY_MS + FLIP_MS)
    expect(story().phase).toBe('ending')
    expect(useApp.getState().tab).toBe('home')
    expect(useApp.getState().stack).toEqual([{ id: 'home' }])
  })

  it('restart() resets the app to health 68 and returns to the cover', () => {
    story().init('present')
    story().jumpTo(1)
    useApp.getState().logChore('trash', 'home')
    expect(useApp.getState().health).not.toBe(68)
    story().restart()
    expect(useApp.getState().health).toBe(68)
    expect(story().phase).toBe('cover')
    expect(story().crossed).toEqual({})
  })

  it('re-arms the chapter 2 reminder after restart', () => {
    story().init('present')
    story().jumpTo(1)
    story().restart()
    story().begin()
    story().jumpTo(1)
    triggerTrashReminder()
    expect(trashShown()).toBe(1)
  })

  it('cancels a pending flip on restart', () => {
    story().init('present')
    story().begin()
    openChore('bathroom')
    openChore('trash')
    emit({ type: 'ui.tap', target: 'hive.meter', screen: 'hive' })
    story().restart()
    vi.advanceTimersByTime(FLIP_DELAY_MS + FLIP_MS)
    expect(story().phase).toBe('cover')
    expect(events).not.toContainEqual({ type: 'story.chapterEnded', chapterId: 'ch1' })
  })
})
