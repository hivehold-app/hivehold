import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deleteResult, listResults, saveResult, type SavedResult } from '@/results/archive'

const result = (participantId: string, startedAt: string, extra: Partial<SavedResult> = {}): SavedResult => ({
  key: `${participantId}@${startedAt}`,
  participantId,
  startedAt,
  savedAt: startedAt,
  json: '{}',
  csv: 'participantId\r\n',
  jsonName: `hivehold_${participantId}.json`,
  csvName: `hivehold_${participantId}.csv`,
  ...extra,
})

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

describe('saved results archive', () => {
  it('lists runs newest first and replaces a run saved again', () => {
    saveResult(result('P01', '2026-11-24T18:00:00.000Z'))
    saveResult(result('P02', '2026-11-25T18:00:00.000Z'))
    saveResult(result('P01', '2026-11-24T18:00:00.000Z', { json: '{"notes":"later"}' }))

    const list = listResults()
    expect(list.map((r) => r.participantId)).toEqual(['P02', 'P01'])
    expect(list[1].json).toBe('{"notes":"later"}')
  })

  it('keeps two runs that reuse a participant ID', () => {
    saveResult(result('P03', '2026-11-24T18:00:00.000Z'))
    saveResult(result('P03', '2026-11-25T18:00:00.000Z'))
    expect(listResults()).toHaveLength(2)
  })

  it('deletes one run', () => {
    saveResult(result('P01', '2026-11-24T18:00:00.000Z'))
    saveResult(result('P02', '2026-11-25T18:00:00.000Z'))
    deleteResult('P01@2026-11-24T18:00:00.000Z')
    expect(listResults().map((r) => r.participantId)).toEqual(['P02'])
  })

  it('ignores corrupt storage', () => {
    localStorage.setItem('hivehold.results', '{not json')
    expect(listResults()).toEqual([])
    localStorage.setItem('hivehold.results', JSON.stringify([{ key: 1 }, result('P04', '2026-11-25T18:00:00.000Z')]))
    expect(listResults().map((r) => r.participantId)).toEqual(['P04'])
  })

  it('drops the oldest runs when storage is full', () => {
    saveResult(result('P01', '2026-11-23T18:00:00.000Z'))
    saveResult(result('P02', '2026-11-24T18:00:00.000Z'))
    // Room for two runs only.
    const real = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k: string, v: string) {
      if ((JSON.parse(v) as unknown[]).length > 2) throw new DOMException('full', 'QuotaExceededError')
      real.call(this, k, v)
    })

    expect(saveResult(result('P03', '2026-11-25T18:00:00.000Z'))).toBe(true)
    expect(listResults().map((r) => r.participantId)).toEqual(['P03', 'P02'])
  })
})
