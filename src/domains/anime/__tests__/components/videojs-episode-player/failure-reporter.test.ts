/**
 * Unit tests for the once-per-source failure reporter.
 *
 * @module domains/anime/__tests__/components/videojs-episode-player/failure-reporter
 */
import { describe, expect, it, vi } from 'vitest'
import { createFailureReporter } from '@anime/components/videojs-episode-player/failure-reporter'

const url = (id: number) => `/api/stream/${id}/1700000000/${'a'.repeat(64)}`

describe('createFailureReporter', () => {
  it('reports the signed ref of a failed source once per page load', () => {
    const send = vi.fn()
    const report = createFailureReporter(send)

    report({ id: 7, url: url(7) })
    report({ id: 7, url: url(7) })
    report({ id: 8, url: url(8) })

    expect(send).toHaveBeenCalledTimes(2)
    expect(send).toHaveBeenNthCalledWith(1, {
      sourceId: '7',
      expiry: '1700000000',
      hmac: 'a'.repeat(64),
    })
  })

  it('ignores sources whose url is not a signed stream url', () => {
    const send = vi.fn()
    createFailureReporter(send)({
      id: 1,
      url: 'https://cdn.example.com/a.m3u8',
    })
    expect(send).not.toHaveBeenCalled()
  })
})
