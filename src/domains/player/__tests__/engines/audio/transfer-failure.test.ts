/**
 * Failed or superseded hand-overs keep exactly one audible element.
 *
 * @module domains/player/__tests__/engines/audio/transfer-failure
 */
import { loadSource, transferPlayback } from '@player/engines/audio/transfer'
import { readMusicPrefs } from '@player/engines/audio/session'
import { FakeAudio } from '@player/__tests__/helpers/audio'
import {
  createMusicRig,
  makeReady,
  musicItem,
} from '@player/__tests__/helpers/music-engine'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const graph = {
  connect: vi.fn(async () => {}),
  setChannel: vi.fn(),
  rampChannel: vi.fn(),
}

beforeEach(() => {
  vi.clearAllMocks()
  graph.connect.mockImplementation(async () => {})
})

afterEach(() => {
  vi.useRealTimers()
})

const playing = () => {
  const from = new FakeAudio()
  const to = new FakeAudio()
  from.paused = false
  from.currentTime = 30
  return { from, to }
}

const run = (
  from: FakeAudio,
  to: FakeAudio,
  extra: { signal?: AbortSignal; onRevert?: () => void } = {}
) =>
  transferPlayback({
    from: from as never,
    to: to as never,
    url: '/media/music/1/video',
    graph: graph as never,
    rate: 1,
    signal: extra.signal ?? new AbortController().signal,
    onSwap: vi.fn(),
    onRevert: extra.onRevert,
  })

describe('loadSource', () => {
  it('leaves no stale seek behind after an aborted load', async () => {
    const element = new FakeAudio()
    const controller = new AbortController()
    const loading = loadSource(element as never, '/a', controller.signal, 63)
    controller.abort()
    await expect(loading).rejects.toThrow()
    element.src = '/b'
    element.emit('loadedmetadata')
    expect(element.currentTime).toBe(0)
  })
})

describe('transferPlayback', () => {
  it('hands `from` back as active when the new element fails after the swap', async () => {
    const { from, to } = playing()
    to.play.mockRejectedValueOnce(new Error('blocked'))
    const onRevert = vi.fn()
    const done = run(from, to, { onRevert })
    makeReady(to)
    await expect(done).rejects.toThrow('blocked')
    expect(onRevert).toHaveBeenCalledTimes(1)
    expect(to.pause).toHaveBeenCalled()
    expect(from.pause).not.toHaveBeenCalled()
    expect(graph.setChannel).toHaveBeenCalledWith(from, 1)
  })

  it('silences the old element at once when aborted during the crossfade', async () => {
    const { from, to } = playing()
    const controller = new AbortController()
    const done = run(from, to, { signal: controller.signal })
    makeReady(to)
    await vi.waitFor(() => expect(graph.rampChannel).toHaveBeenCalled())
    controller.abort()
    await done
    expect(from.pause).toHaveBeenCalledTimes(1)
  })
})

describe('superseded change', () => {
  it('does not persist the mode of a change a newer one replaced', async () => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 503 }))
    )
    const rig = createMusicRig()
    await rig.loadItem(musicItem)
    await rig.engine.play()
    const first = rig.engine.setMode('video')
    makeReady(rig.video)
    await vi.waitFor(() => expect(rig.video.play).toHaveBeenCalled())
    void rig.engine.setVersion(2)
    expect(await first).toBe(false)
    expect(readMusicPrefs().mode).toBe('audio')
    vi.unstubAllGlobals()
  })
})
