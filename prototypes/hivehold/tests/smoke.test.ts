import { describe, expect, it } from 'vitest'
import { TEST_LAYER_MARKER } from '@/test/marker'

describe('scaffold', () => {
  it('exposes the test-layer marker', () => {
    expect(TEST_LAYER_MARKER).toBe('__HIVEHOLD_TEST_LAYER__')
  })
})
