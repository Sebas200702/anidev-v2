/**
 * Session call and batch transport.
 *
 * @module domains/player/__tests__/scene-contribute/session-send
 */
import { describe, expect, it, vi } from 'vitest'
import {
  globalFetch,
  sendBatch,
  BATCH_URL,
} from '@player/scene-contribute/send-batch'
import { requestSession, SESSION_URL } from '@player/scene-contribute/session'

const target = {
  animeId: 1,
  episode: 2,
  sourceId: 's1',
  url: '/api/stream/x',
  format: 'hls',
  durationMs: 1_440_000.4,
}
const reply = (data: unknown, ok = true) =>
  vi.fn().mockResolvedValue({ ok, json: async () => ({ data }) })

describe('requestSession', () => {
  it('posts the contract body with the device', async () => {
    const fetchImpl = reply({
      token: 't',
      wanted: [{ startMs: 0, endMs: 10 }],
      fps: 1.5,
      expiresAt: 5,
    })
    const s = await requestSession(target, 'coarse', fetchImpl)
    expect(fetchImpl.mock.calls[0][0]).toBe(SESSION_URL)
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body)).toEqual({
      animeId: 1,
      episode: 2,
      sourceId: 's1',
      durationMs: 1_440_000,
      device: 'coarse',
    })
    expect(s).toMatchObject({ token: 't', fps: 1.5 })
  })

  it('returns null for a null token, empty wanted, bad status or a throw', async () => {
    const ok = { wanted: [{ startMs: 0, endMs: 1 }], fps: 3, expiresAt: null }
    expect(
      await requestSession(target, 'fine', reply({ ...ok, token: null }))
    ).toBeNull()
    expect(
      await requestSession(
        target,
        'fine',
        reply({ ...ok, token: 't', wanted: [] })
      )
    ).toBeNull()
    expect(await requestSession(target, 'fine', reply({}, false))).toBeNull()
    expect(
      await requestSession(
        target,
        'fine',
        vi.fn().mockRejectedValue(new Error('x'))
      )
    ).toBeNull()
  })
})

describe('sendBatch', () => {
  const batch = { startMs: 0, endMs: 1, frames: [{ t: 0, p: 'a', d: 'b' }] }

  it('uses a keepalive fetch normally', () => {
    const fetchImpl = vi.fn().mockResolvedValue({})
    sendBatch('tok', batch, { fetchImpl }, false)
    expect(fetchImpl.mock.calls[0][0]).toBe(BATCH_URL)
    expect(fetchImpl.mock.calls[0][1]).toMatchObject({
      method: 'POST',
      keepalive: true,
    })
    expect(JSON.parse(fetchImpl.mock.calls[0][1].body)).toEqual({
      token: 'tok',
      ...batch,
    })
  })

  it('uses sendBeacon with a JSON Blob on page exit', () => {
    const fetchImpl = vi.fn()
    const sendBeacon = vi.fn().mockReturnValue(true)
    sendBatch('tok', batch, { fetchImpl, sendBeacon }, true)
    expect(fetchImpl).not.toHaveBeenCalled()
    const [url, blob] = sendBeacon.mock.calls[0]
    expect(url).toBe(BATCH_URL)
    expect((blob as Blob).type).toBe('application/json')
  })

  it('never throws, even when fetch rejects or throws', () => {
    expect(() =>
      sendBatch(
        't',
        batch,
        { fetchImpl: vi.fn().mockRejectedValue(new Error('x')) },
        false
      )
    ).not.toThrow()
    expect(() =>
      sendBatch(
        't',
        batch,
        {
          fetchImpl: () => {
            throw new Error('x')
          },
        },
        false
      )
    ).not.toThrow()
  })
})

describe('globalFetch', () => {
  it('resolves window.fetch at call time (a later wrapper still sees it)', async () => {
    const original = globalThis.fetch
    const first = vi.fn().mockResolvedValue({ ok: true })
    globalThis.fetch = first as never
    const captured = globalFetch // taken before the wrapper is installed
    const wrapper = vi.fn().mockResolvedValue({ ok: true })
    globalThis.fetch = wrapper as never
    try {
      await captured('/x')
      expect(wrapper).toHaveBeenCalledWith('/x', undefined)
      expect(first).not.toHaveBeenCalled()
    } finally {
      globalThis.fetch = original
    }
  })
})
