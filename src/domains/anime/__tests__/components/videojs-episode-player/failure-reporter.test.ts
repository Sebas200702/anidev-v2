/**
 * Unit tests for the once-per-source failure reporter.
 *
 * @module domains/anime/__tests__/components/videojs-episode-player/failure-reporter
 */
import { describe, expect, it, vi } from 'vitest'
import { createFailureReporter } from '@anime/components/videojs-episode-player/failure-reporter'

const url = (id: string) => `/api/stream/${id}/1700000000/${'a'.repeat(64)}`

describe('createFailureReporter', () => {
  it('reports the signed ref of a failed source once per page load', () => {
    const send = vi.fn()
    const report = createFailureReporter(send)

    report({ id: '9.sun.sub', url: url('9.sun.sub') })
    report({ id: '9.sun.sub', url: url('9.sun.sub') })
    report({ id: '9.bee.sub', url: url('9.bee.sub') })

    expect(send).toHaveBeenCalledTimes(2)
    expect(send).toHaveBeenNthCalledWith(1, {
      sourceId: '9.sun.sub',
      expiry: '1700000000',
      hmac: 'a'.repeat(64),
    })
  })

  it('ignores sources whose url is not a signed stream url', () => {
    const send = vi.fn()
    createFailureReporter(send)({
      id: '9.sun.sub',
      url: 'https://cdn.example.com/a.m3u8',
    })
    expect(send).not.toHaveBeenCalled()
  })
})
