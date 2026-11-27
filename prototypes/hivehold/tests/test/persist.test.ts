import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { emit } from '@/events/bus'
import { useApp } from '@/app/store'
import { useStory } from '@/story/engine'
import { REMINDER } from '@/app/reminders'
import {
  clearSnapshot,
  exportedIds,
  installAutosave,
  loadSnapshot,
  markExported,
  resume,
} from '@/test/persist'
import { sound } from '@/shell/sound'
import { useSession } from '@/test/session'

const META = { participantId: 'P03', facilitator: 'Ana', noteTaker: 'Ben', device: 'Study laptop', soundOn: false }

let stopAutosave: () => void
beforeAll(() => {
  stopAutosave = installAutosave()
})
afterAll(() => stopAutosave())

beforeEach(() => {
  vi.useFakeTimers()
  sessionStorage.clear()
  localStorage.clear()
  useApp.getState().reset()
  useStory.getState().init('test')
  useSession.getState().resetAll()
})

afterEach(() => {
  useStory.getState().restart()
  useSession.getState().resetAll()
  vi.useRealTimers()
})

// What a page refresh leaves behind: fresh stores, the sessionStorage mirror intact.
const reload = () => {
  useApp.getState().reset()
  useStory.getState().init('test')
  useSession.getState().resetAll()
}

describe('session persistence (Review Focus 3)', () => {
  it('saves on every recorded event and resumes mid chapter 2 with the reminder re-armed', () => {
    useSession.getState().start(META)
    useStory.getState().begin()
    useStory.getState().cross('c1-late')
    useStory.getState().cross('c1-whose')
    useStory.getState().cross('c1-today')
    useStory.getState().cross('c1-overall')
    vi.advanceTimersByTime(2000) // the page flip
    expect(useStory.getState().index).toBe(1)

    useApp.setState({ health: 77 })
    emit({ type: 'ui.tap', target: 'tab.calendar', screen: 'home' })
    const count = useSession.getState().events.length
    expect(loadSnapshot()?.session.events).toHaveLength(count)

    reload()
    expect(useSession.getState().phase).toBe('setup')
    resume(loadSnapshot()!)

    expect(useApp.getState().health).toBe(77)
    expect(useStory.getState()).toMatchObject({ phase: 'chapter', index: 1 })
    expect(useSession.getState()).toMatchObject({ phase: 'story', meta: META })
    expect(useSession.getState().events).toHaveLength(count)
    expect(useSession.getState().t0).not.toBeNull()

    expect(useApp.getState().notifications).toHaveLength(0)
    vi.advanceTimersByTime(REMINDER.fallbackMs)
    expect(useApp.getState().notifications.map((n) => n.id)).toContain('trash')
    expect(useSession.getState().events.at(-1)).toMatchObject({ chapter: 'ch2' })
    // The tracker came back too: the banner starts T2.
    expect(useSession.getState().tracker.currentTask()).toBe('T2')
  })

  it('keeps items crossed before the refresh, such as an answered quiz', () => {
    useSession.getState().start(META)
    useStory.getState().begin()
    useStory.getState().cross('c1-late')
    reload()
    resume(loadSnapshot()!)
    expect(useStory.getState().crossed).toEqual({ 'c1-late': 'done' })
    expect(useStory.getState().phase).toBe('chapter')
  })

  it('restores sound and notes the refresh gap as an untasked note', () => {
    useSession.getState().start({ ...META, soundOn: true })
    useStory.getState().begin()
    reload()
    sound.setEnabled(false)
    vi.advanceTimersByTime(42_000)
    resume(loadSnapshot()!)
    expect(sound.enabled).toBe(true)
    expect(useSession.getState().notes.at(-1)).toMatchObject({ taskId: null, text: 'resumed after refresh (gap 42 s)' })
    sound.setEnabled(true)
  })

  it('has nothing to resume before a session starts, or after it is cleared', () => {
    expect(loadSnapshot()).toBeNull()
    useSession.getState().start(META)
    expect(loadSnapshot()?.session.meta?.participantId).toBe('P03')
    clearSnapshot()
    expect(loadSnapshot()).toBeNull()
  })

  it('remembers exported participant IDs once each', () => {
    expect(exportedIds()).toEqual([])
    markExported('P03')
    markExported('P03')
    markExported('P04')
    expect(exportedIds()).toEqual(['P03', 'P04'])
  })
})
