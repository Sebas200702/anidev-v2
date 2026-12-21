/**
 * Idle-safe blocking wait and error-resilient loop of the crowd verifier.
 *
 * @module domains/search/__tests__/scripts/crowd-loop
 */
import { describe, expect, it, vi } from 'vitest'
import { blockSeconds, runLoop } from '@scripts/scene-index/crowd-loop'

const COMMAND_TIMEOUT_MS = 3_000

describe('blockSeconds', () => {
  it('waits less than the client command timeout', () => {
    expect(blockSeconds(COMMAND_TIMEOUT_MS) * 1000).toBeLessThan(
      COMMAND_TIMEOUT_MS
    )
    expect(blockSeconds(COMMAND_TIMEOUT_MS)).toBeGreaterThanOrEqual(1)
  })
})

describe('runLoop', () => {
  it('logs, backs off and keeps going after an iteration throws', async () => {
    let stop = false
    const step = vi
      .fn()
      .mockRejectedValueOnce(new Error('Command timed out'))
      .mockImplementation(async () => {
        stop = true
      })
    const sleep = vi.fn(async () => {})
    const log = vi.fn()
    await runLoop({ step, isStopped: () => stop, sleep, log, backoffMs: 50 })
    expect(step).toHaveBeenCalledTimes(2)
    expect(sleep).toHaveBeenCalledWith(50)
    expect(log).toHaveBeenCalledTimes(1)
  })
})
