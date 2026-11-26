import { describe, expect, it } from 'vitest'
import { HEALTH_START, choreStatus } from '@/app/rules'
import { seed } from '@/app/seed'

describe('seed', () => {
  it('starts the study household on Wednesday morning', () => {
    const s = seed()
    expect(s.people).toHaveLength(4)
    expect(s.chores).toHaveLength(8)
    expect(s.health).toBe(68)
    expect(s.health).toBe(HEALTH_START)
    expect(s.clock).toEqual({ day: 'Wed', time: '8:15' })
  })

  it('has exactly one late chore at the seed clock: the bathroom', () => {
    const s = seed()
    const late = s.chores.filter((c) => choreStatus(c, s.clock) === 'late')
    expect(late.map((c) => c.id)).toEqual(['bathroom'])
  })

  it('has no plant chores', () => {
    expect(seed().chores.filter((c) => /plant/i.test(c.name))).toEqual([])
  })

  it('has a realistic logbook with one row done on a housemate’s behalf', () => {
    const { logbook } = seed()
    expect(logbook.length).toBeGreaterThanOrEqual(8)
    expect(logbook.filter((r) => r.onBehalfOf)).toHaveLength(1)
  })

  it('returns fresh state each call so a reset cannot see old mutations', () => {
    const a = seed()
    a.chores[0].doneAt = { day: 'Wed', time: '9:00' }
    a.people[0].streak = 99
    const b = seed()
    expect(b.chores[0].doneAt).toBeUndefined()
    expect(b.people[0].streak).not.toBe(99)
  })
})
