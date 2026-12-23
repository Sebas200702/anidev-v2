/**
 * @module domains/party/__tests__/session/backoff
 */
import { describe, expect, it } from 'vitest'
import {
  BACKOFF_BASE_MS,
  BACKOFF_MAX_MS,
  backoffDelay,
} from '@party/session/backoff'

describe('backoffDelay', () => {
  it('doubles the step each attempt, keeping half of it fixed', () => {
    expect(backoffDelay(0, () => 0)).toBe(BACKOFF_BASE_MS / 2)
    expect(backoffDelay(1, () => 0)).toBe(BACKOFF_BASE_MS)
    expect(backoffDelay(2, () => 0)).toBe(BACKOFF_BASE_MS * 2)
  })

  it('adds up to the other half as jitter', () => {
    expect(backoffDelay(0, () => 0.999)).toBeLessThanOrEqual(BACKOFF_BASE_MS)
    expect(backoffDelay(0, () => 0.999)).toBeGreaterThan(BACKOFF_BASE_MS * 0.9)
  })

  it('never grows past the cap', () => {
    expect(backoffDelay(50, () => 0.999)).toBeLessThanOrEqual(BACKOFF_MAX_MS)
    expect(backoffDelay(50, () => 0)).toBe(BACKOFF_MAX_MS / 2)
  })
})
