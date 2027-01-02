import { describe, expect, it, vi } from 'vitest'

import { loadWithRetry } from '@player/cast/backends/google-load'

describe('loading on the TV', () => {
  it('tries once more when the TV could not load', async () => {
    const loadMedia = vi
      .fn()
      .mockRejectedValueOnce('load_media_failed')
      .mockResolvedValue(undefined)

    await loadWithRetry(
      () => ({ loadMedia }),
      () => 'request',
      () => true
    )

    expect(loadMedia).toHaveBeenCalledTimes(2)
  })

  it('does not retry media that was already replaced', async () => {
    const loadMedia = vi.fn().mockResolvedValue('session_error')

    await expect(
      loadWithRetry(
        () => ({ loadMedia }),
        () => 'request',
        () => false
      )
    ).rejects.toThrow('session_error')
    expect(loadMedia).toHaveBeenCalledOnce()
  })
})
