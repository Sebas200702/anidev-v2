/**
 * Tests for the per-request load failure marker.
 *
 * @module lib/observability/__tests__/load-failure
 */
import { describe, expect, it } from 'vitest'
import {
  hasLoadFailure,
  markLoadFailure,
  markRejected,
} from '@lib/observability/load-failure'
import { runWithRequestTiming } from '@lib/observability/request-timing'
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'

const notFound = new DomainError(ErrorCodes.ANIME_NOT_FOUND, 'none')

describe('load failure marker', () => {
  it('marks the current request only', async () => {
    const run = (fail: boolean) =>
      runWithRequestTiming(async () => {
        if (fail) markLoadFailure(new Error('db'))
        await Promise.resolve()
        return hasLoadFailure()
      })

    await expect(Promise.all([run(true), run(false)])).resolves.toEqual([
      true,
      false,
    ])
  })

  it('is a no-op outside a request', () => {
    markLoadFailure(new Error('db'))

    expect(hasLoadFailure()).toBe(false)
  })

  it('ignores a "no such record" answer', () => {
    runWithRequestTiming(() => {
      markLoadFailure(notFound)
      expect(hasLoadFailure()).toBe(false)
    })
  })

  it('marks when any settled result is a real failure', async () => {
    const fine = await Promise.allSettled([
      Promise.resolve(null),
      Promise.reject(notFound),
    ])
    const failed = await Promise.allSettled([Promise.reject(new Error('db'))])

    runWithRequestTiming(() => {
      markRejected(fine)
      expect(hasLoadFailure()).toBe(false)
      markRejected(failed)
      expect(hasLoadFailure()).toBe(true)
    })
  })
})
