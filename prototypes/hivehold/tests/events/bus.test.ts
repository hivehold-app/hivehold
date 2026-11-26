import { afterEach, describe, expect, it, vi } from 'vitest'
import { emit, subscribe } from '@/events/bus'
import type { BusEvent } from '@/events/types'

const unsubs: (() => void)[] = []
const listen = (fn: (e: BusEvent) => void) => unsubs.push(subscribe(fn))

afterEach(() => {
  unsubs.splice(0).forEach((u) => u())
  vi.restoreAllMocks()
})

describe('event bus', () => {
  it('delivers events to every subscriber in order', () => {
    const seen: string[] = []
    listen((e) => seen.push(`a:${e.type}`))
    listen((e) => seen.push(`b:${e.type}`))
    emit({ type: 'tab.selected', tab: 'hive' })
    emit({ type: 'story.ended' })
    expect(seen).toEqual(['a:tab.selected', 'b:tab.selected', 'a:story.ended', 'b:story.ended'])
  })

  it('unsubscribe stops delivery', () => {
    const fn = vi.fn()
    const unsubscribe = subscribe(fn)
    emit({ type: 'tab.selected', tab: 'home' })
    unsubscribe()
    emit({ type: 'tab.selected', tab: 'buzz' })
    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('a throwing listener does not block later listeners', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const later = vi.fn()
    listen(() => {
      throw new Error('boom')
    })
    listen(later)
    const event: BusEvent = { type: 'notification.shown', id: 'trash' }
    emit(event)
    expect(later).toHaveBeenCalledWith(event)
    expect(error).toHaveBeenCalledTimes(1)
  })
})
