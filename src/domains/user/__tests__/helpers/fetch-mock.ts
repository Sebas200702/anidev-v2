import { afterEach, beforeEach, vi } from 'vitest'

/**
 * Registers the per-test lifecycle that swaps `fetch` for a fresh mock.
 * Call once at the top level of a test file.
 */
export const installFetchMock = () => {
  const fetchMock = vi.fn()
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })
  return fetchMock
}
