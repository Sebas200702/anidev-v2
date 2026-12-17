import { afterEach, expect, it, vi } from 'vitest'
import { savePreferences } from '@user/components/onboarding-step/script'

afterEach(() => vi.unstubAllGlobals())

it('sends the answers, and nothing when there are none', async () => {
  const fetchMock = vi.fn().mockResolvedValue({ ok: true })
  vi.stubGlobal('fetch', fetchMock)

  expect(await savePreferences('u1', {})).toBe(true)
  expect(fetchMock).not.toHaveBeenCalled()

  expect(await savePreferences('u1', { interests: ['manga'] })).toBe(true)
  const [url, init] = fetchMock.mock.calls[0]
  expect(`${init.method} ${url}`).toBe('PATCH /api/user/u1/preferences')
  expect(init.body).toBe('{"interests":["manga"]}')
})

it('reports a rejected or failed request', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: false }))
  expect(await savePreferences('u1', { interests: [] })).toBe(false)
  vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('offline')))
  expect(await savePreferences('u1', { interests: [] })).toBe(false)
})
