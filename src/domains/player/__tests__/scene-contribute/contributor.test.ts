// @vitest-environment happy-dom
// @vitest-environment-options {"url":"https://app.test/"}
/**
 * Contributor lifecycle: no work without a token, cast stop, opt-out.
 *
 * @module domains/player/__tests__/scene-contribute/contributor
 */
import { describe, expect, it, vi } from 'vitest'
import { createSceneContributor } from '@player/scene-contribute/contributor'
import type { ContributeTarget } from '@player/scene-contribute/types'

const target: ContributeTarget = {
  animeId: 1,
  episode: 1,
  sourceId: 's',
  url: '/api/stream/x.m3u8',
  format: 'hls',
  durationMs: 1_000_000,
}
const session = {
  token: 'tok',
  wanted: [{ startMs: 0, endMs: 1000 }],
  fps: 3,
  expiresAt: null,
}

const make = (data: unknown, extra: Record<string, unknown> = {}) => {
  const video = document.createElement('video')
  Object.defineProperty(video, 'paused', { value: false })
  Object.defineProperty(video, 'readyState', { value: 4 })
  const fetchImpl = vi
    .fn()
    .mockResolvedValue({ ok: true, json: async () => ({ data }) })
  const worker = { postMessage: vi.fn(), terminate: vi.fn(), onmessage: null }
  const createWorker = vi.fn(() => worker as unknown as Worker)
  const contributor = createSceneContributor(video, {
    fetchImpl,
    isOptedIn: () => true,
    saveData: () => false,
    device: () => 'fine',
    pipeline: {
      createWorker,
      startSampler: (() => () => undefined) as never,
      createCapturer: (() => async () => ({})) as never,
    },
    ...extra,
  })
  return { contributor, fetchImpl, createWorker, worker }
}
const tick = () => new Promise((r) => setTimeout(r, 0))

describe('createSceneContributor', () => {
  it('does no work at all when the session token is null', async () => {
    const { contributor, fetchImpl, createWorker } = make({
      ...session,
      token: null,
    })
    contributor.start(target)
    await tick()
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(createWorker).not.toHaveBeenCalled()
  })

  it('starts the pipeline with a token and stops it', async () => {
    const { contributor, createWorker, worker } = make(session)
    contributor.start(target)
    await tick()
    expect(createWorker).toHaveBeenCalledTimes(1)
    contributor.stop()
    expect(worker.terminate).toHaveBeenCalled()
  })

  it.each([
    ['casting', { isCasting: () => true }],
    ['opted out', { isOptedIn: () => false }],
    ['saveData', { saveData: () => true }],
  ])('makes no request while %s', async (_n, extra) => {
    const { contributor, fetchImpl } = make(session, extra)
    contributor.start(target)
    await tick()
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('stops when casting starts', async () => {
    let castStart: () => void = () => undefined
    const { contributor, worker } = make(session, {
      onCastStart: (cb: () => void) => {
        castStart = cb
        return () => undefined
      },
    })
    contributor.start(target)
    await tick()
    castStart?.()
    expect(worker.terminate).toHaveBeenCalled()
  })

  it('swallows a failing session request', async () => {
    const { contributor } = make(session, {
      fetchImpl: vi.fn().mockRejectedValue(new Error('down')),
    })
    expect(() => contributor.start(target)).not.toThrow()
    await tick()
  })
})
