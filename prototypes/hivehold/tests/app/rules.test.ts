import { describe, expect, it } from 'vitest'
import { choreStatus, dayIndex, healthBand, isOnTime, lateDays } from '@/app/rules'
import type { Chore, Clock } from '@/app/types'

const trash: Chore = { id: 'trash', name: 'Take out trash & recycling', owner: 'maya', day: 'Wed', dueTime: '21:00' }
const bathroom: Chore = { id: 'bathroom', name: 'Clean bathroom', owner: 'sam', day: 'Tue' }
const vacuum: Chore = { id: 'vacuum', name: 'Vacuum living room', owner: 'maya', day: 'Fri' }
const counters: Chore = {
  id: 'counters',
  name: 'Wipe kitchen counters',
  owner: 'jordan',
  day: 'Wed',
  doneAt: { day: 'Wed', time: '7:50' },
}
const wedMorning: Clock = { day: 'Wed', time: '8:15' }

describe('healthBand', () => {
  it('maps health to the four bands at their edges', () => {
    expect(healthBand(80)).toBe('Thriving')
    expect(healthBand(79)).toBe('Buzzing')
    expect(healthBand(60)).toBe('Buzzing')
    expect(healthBand(59)).toBe('Drowsy')
    expect(healthBand(40)).toBe('Drowsy')
    expect(healthBand(39)).toBe('Wilting')
  })
})

describe('dayIndex', () => {
  it('counts from Monday', () => {
    expect(dayIndex('Mon')).toBe(0)
    expect(dayIndex('Sun')).toBe(6)
  })
})

describe('choreStatus and lateDays', () => {
  it('marks a chore from an earlier day as late, counting the days', () => {
    expect(choreStatus(bathroom, wedMorning)).toBe('late')
    expect(lateDays(bathroom, wedMorning)).toBe(1)
    expect(lateDays(bathroom, { day: 'Thu', time: '9:00' })).toBe(2)
  })

  it('marks a chore due today as today until its due time passes', () => {
    expect(choreStatus(trash, wedMorning)).toBe('today')
    expect(lateDays(trash, wedMorning)).toBe(0)
    expect(choreStatus(trash, { day: 'Wed', time: '21:30' })).toBe('late')
  })

  it('treats a chore with no due time as due by end of day', () => {
    expect(choreStatus(bathroom, { day: 'Tue', time: '23:59' })).toBe('today')
  })

  it('marks future chores upcoming and finished chores done', () => {
    expect(choreStatus(vacuum, wedMorning)).toBe('upcoming')
    expect(choreStatus(counters, wedMorning)).toBe('done')
    expect(lateDays(counters, { day: 'Sun', time: '12:00' })).toBe(0)
  })
})

describe('isOnTime', () => {
  it('is on time before the due time on the due day, late after it', () => {
    expect(isOnTime(trash, { day: 'Wed', time: '18:40' })).toBe(true)
    expect(isOnTime(trash, { day: 'Wed', time: '21:00' })).toBe(true)
    expect(isOnTime(trash, { day: 'Wed', time: '21:30' })).toBe(false)
  })

  it('compares hours numerically, not as strings', () => {
    expect(isOnTime(trash, { day: 'Wed', time: '9:30' })).toBe(true)
  })

  it('is on time on any earlier day and late on any later day', () => {
    expect(isOnTime(trash, { day: 'Tue', time: '23:00' })).toBe(true)
    expect(isOnTime(bathroom, { day: 'Tue', time: '23:59' })).toBe(true)
    expect(isOnTime(bathroom, wedMorning)).toBe(false)
  })
})
