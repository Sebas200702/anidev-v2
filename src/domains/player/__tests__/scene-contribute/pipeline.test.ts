// @vitest-environment happy-dom
/**
 * Sampling pipeline: wanted clipping, low-info skip, seek split, pagehide.
 *
 * @module domains/player/__tests__/scene-contribute/pipeline
 */
import { describe, expect, it, vi } from 'vitest'
import { startPipeline } from '@player/scene-contribute/pipeline'

const setup = (
  wanted = [{ startMs: 0, endMs: 100_000 }],
  device = 'fine' as const
) => {
  const video = document.createElement('video')
  let onSample: (t: number) => void = () => undefined
  const worker = {
    onmessage: null as ((e: MessageEvent) => void) | null,
    postMessage: vi.fn(),
    terminate: vi.fn(),
  }
  let id = 0
  const modes: string[] = []
  const batches: Array<[unknown, boolean]> = []
  const stop = startPipeline({
    video,
    session: { wanted, fps: 3 },
    device,
    onBatch: (b, exit) => batches.push([b, exit]),
    deps: {
      createWorker: () => worker as unknown as Worker,
      startSampler: ((_v: unknown, fps: number, cb: (t: number) => void) => {
        expect(fps).toBe(3)
        onSample = cb
        return () => undefined
      }) as never,
      createCapturer: ((_v: unknown, getMode: () => string) => async () => {
        modes.push(getMode())
        return {
          request: { id: id++, width: 1, height: 1 },
          transfer: [],
          mainMs: 0,
        }
      }) as never,
    },
  })
  const sample = async (t: number, lowInfo = false) => {
    onSample(t)
    await Promise.resolve()
    await Promise.resolve()
    const sent = worker.postMessage.mock.calls.at(-1)?.[0]
    worker.onmessage?.({
      data: {
        id: sent?.id,
        ok: true,
        phash: 'a'.repeat(16),
        dhash: 'b'.repeat(16),
        lowInfo,
      },
    } as MessageEvent)
  }
  return { video, worker, sample, stop, batches, modes }
}

describe('startPipeline', () => {
  it('hashes inside wanted ranges only and cuts when leaving one', async () => {
    const { sample, worker, batches } = setup([{ startMs: 1000, endMs: 3000 }])
    await sample(0.5) // outside
    expect(worker.postMessage).not.toHaveBeenCalled()
    await sample(1.0)
    await sample(1.4)
    await sample(5) // outside: closes the range
    expect(batches).toHaveLength(1)
    expect(batches[0][0]).toMatchObject({ startMs: 1000, endMs: 1400 })
  })

  it('skips low-information frames', async () => {
    const { sample, stop, batches } = setup()
    await sample(1, true)
    await sample(2, false)
    stop()
    expect((batches[0][0] as { frames: unknown[] }).frames).toHaveLength(1)
  })

  it('a seek starts a new range and drops results captured before it', async () => {
    const { sample, video, worker, batches } = setup()
    await sample(10)
    await sample(10.4)
    video.dispatchEvent(new Event('seeking'))
    await sample(60)
    expect(batches.map(([b]) => (b as { startMs: number }).startMs)).toEqual([
      10_000,
    ])
    video.dispatchEvent(new Event('pause'))
    expect(batches).toHaveLength(2)
    expect(worker.postMessage).toHaveBeenCalledTimes(3)
  })

  it('flags batches cut by pagehide so they go out by beacon', async () => {
    const { sample, batches } = setup()
    await sample(3)
    window.dispatchEvent(new Event('pagehide'))
    expect(batches[0][1]).toBe(true)
  })

  it('picks the capture mode by device and stops the worker', async () => {
    const touch = setup(undefined, 'coarse' as never)
    await touch.sample(1)
    expect(touch.modes[0]).toBe('bitmap-native')
    touch.stop()
    expect(touch.worker.terminate).toHaveBeenCalled()
  })
})
