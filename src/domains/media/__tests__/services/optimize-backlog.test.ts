import { describe, expect, it, vi } from 'vitest'

const pending = vi.hoisted(() => ({ main: 0, small: 0 }))
vi.mock('@media/utils/image/concurrency-limit', () => ({
  isOptimizationQueueFull: () => pending.main >= 48,
  isOptimizationBacklogFull: (width?: number) =>
    (width && width <= 64 ? pending.small : pending.main) >= 128,
}))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))

import { isBacklogFull } from '@media/services/optimize-media/degrade'

describe('optimization backlog', () => {
  it('stops queueing past the limit, on the lane of the width', () => {
    pending.main = 127
    expect(isBacklogFull(320)).toBe(false)
    pending.main = 128
    expect(isBacklogFull(320)).toBe(true)
    expect(isBacklogFull(16)).toBe(false)
    pending.small = 128
    expect(isBacklogFull(16)).toBe(true)
  })
})
