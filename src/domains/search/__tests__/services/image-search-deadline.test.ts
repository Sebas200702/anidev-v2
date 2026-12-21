/**
 * Unit tests for the end-to-end search deadline helper.
 *
 * @module domains/search/__tests__/services/image-search-deadline
 */

import {
  capSignal,
  createDeadline,
  IMAGE_SEARCH_BUDGET_MS,
} from '@search/services/image-search/deadline'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('createDeadline', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('uses a 5 s default budget', () => {
    expect(IMAGE_SEARCH_BUDGET_MS).toBe(5_000)
  })

  it('counts down remaining time and aborts its signal at expiry', () => {
    const deadline = createDeadline(1_000)
    expect(deadline.remaining()).toBe(1_000)
    vi.advanceTimersByTime(400)
    expect(deadline.remaining()).toBe(600)
    expect(deadline.expired()).toBe(false)
    vi.advanceTimersByTime(600)
    expect(deadline.remaining()).toBe(0)
    expect(deadline.expired()).toBe(true)
    expect(deadline.signal().aborted).toBe(true)
    deadline.dispose()
  })

  it('race resolves null when the budget runs out first', async () => {
    const deadline = createDeadline(1_000)
    const pending = deadline.race(new Promise<string>(() => {}))
    vi.advanceTimersByTime(1_000)
    await expect(pending).resolves.toBeNull()
    await expect(deadline.race(Promise.resolve('ok'))).resolves.toBeNull()
    deadline.dispose()
  })

  it('race passes the value through while time remains', async () => {
    const deadline = createDeadline(1_000)
    await expect(deadline.race(Promise.resolve('ok'))).resolves.toBe('ok')
    deadline.dispose()
  })
})

describe('capSignal', () => {
  it('aborts with the external signal and honors an aborted one', () => {
    const ctrl = new AbortController()
    const signal = capSignal(60_000, ctrl.signal)
    expect(signal.aborted).toBe(false)
    ctrl.abort()
    expect(signal.aborted).toBe(true)
    expect(capSignal(60_000, AbortSignal.abort()).aborted).toBe(true)
  })
})
