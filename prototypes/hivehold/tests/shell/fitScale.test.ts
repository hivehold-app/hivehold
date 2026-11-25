import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { FRAME_HEIGHT, FRAME_WIDTH, useFitScale } from '@/shell/phone/useFitScale'

afterEach(() => vi.unstubAllGlobals())

describe('useFitScale', () => {
  it('fits 88% of the viewport height on a wide screen, never above 1', () => {
    vi.stubGlobal('innerWidth', 1440)
    vi.stubGlobal('innerHeight', 900)
    expect(renderHook(() => useFitScale()).result.current).toBeCloseTo((0.88 * 900) / FRAME_HEIGHT)
    vi.stubGlobal('innerHeight', 2000)
    expect(renderHook(() => useFitScale()).result.current).toBe(1)
  })

  it('fits the viewport width with a 16 px gutter on a phone', () => {
    vi.stubGlobal('innerWidth', 375)
    vi.stubGlobal('innerHeight', 1000) // tall enough that width binds
    expect(renderHook(() => useFitScale()).result.current).toBeCloseTo((375 - 32) / FRAME_WIDTH)
  })
})
