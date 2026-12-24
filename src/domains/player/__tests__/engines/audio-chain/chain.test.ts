import { DEFAULT_AUDIO } from '@player/default-extras'
import { createAudioChain } from '@player/engines/audio-chain/chain'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FakeAudio, FakeContext } from '@player/__tests__/helpers/audio'

type Node = { connect: ReturnType<typeof vi.fn> }

const rig = () => {
  const context = new FakeContext()
  const chain = createAudioChain(() => context as unknown as AudioContext)
  return { context, chain }
}
const element = (src = '') => {
  const audio = new FakeAudio()
  audio.src = src
  return audio as unknown as HTMLMediaElement
}
const target = (node: unknown, index = 0) =>
  (node as Node).connect.mock.calls[index]?.[0]

afterEach(() => vi.unstubAllGlobals())

describe('the chain', () => {
  it('connects the nodes in order, ending in the destination', () => {
    const { context, chain } = rig()
    chain.getContext()
    const [music, anime, trailer, general, preamp, mono, makeup] = context.gains
    const [night, limiter] = context.compressors as unknown as Node[]
    const filters = context.filters as unknown as Node[]
    const [panner] = context.panners
    expect(target(music)).toBe(general)
    expect(target(trailer)).toBe(general)
    expect(target(anime)).toBe(general)
    expect(target(general)).toBe(preamp)
    expect(target(preamp)).toBe(filters[0])
    filters.slice(0, -1).forEach((filter, index) => {
      expect(target(filter)).toBe(filters[index + 1])
    })
    expect(target(filters.at(-1))).toBe(mono)
    expect(target(mono)).toBe(panner)
    expect(target(panner)).toBe(night)
    expect(target(night)).toBe(makeup)
    expect(target(makeup)).toBe(limiter)
    expect(target(limiter)).toBe(context.destination)
  })

  it('makes shelves at both ends of the ten bands and an eleventh for dialogue', () => {
    const { context, chain } = rig()
    chain.getContext()
    expect(context.filters.map((filter) => filter.type)).toEqual([
      'lowshelf',
      ...Array(8).fill('peaking'),
      'highshelf',
      'peaking',
    ])
  })

  it('uses the same context every time and hands out one input per kind', () => {
    const { context, chain } = rig()
    expect(chain.getContext()).toBe(chain.getContext())
    expect(chain.input('music')).toBe(context.gains[0])
    expect(chain.input('anime')).toBe(context.gains[1])
    expect(chain.input('trailer')).toBe(context.gains[2])
  })

  it('sets the nodes from the preferences, before and after the context exists', () => {
    const { context, chain } = rig()
    chain.apply({
      ...DEFAULT_AUDIO,
      volume: { general: 150, music: 50, anime: 100, trailer: 100 },
    })
    chain.getContext()
    expect(context.gains[3]?.gain.value).toBe(1.5)
    expect(context.gains[0]?.gain.value).toBe(0.5)
  })

  it('updates the same nodes live', () => {
    const { context, chain } = rig()
    chain.getContext()
    const created = context.createGain.mock.calls.length
    chain.apply({
      ...DEFAULT_AUDIO,
      volume: { general: 120, music: 90, anime: 110, trailer: 100 },
      preamp: 6,
      bands: { ...DEFAULT_AUDIO.bands, f1k: -5 },
      isDialogueBoost: true,
      balance: 50,
      isMono: true,
      isNightMode: true,
    })
    expect(context.createGain).toHaveBeenCalledTimes(created)
    expect(context.gains[3]?.gain.value).toBe(1.2)
    expect(context.gains[0]?.gain.value).toBe(0.9)
    expect(context.gains[1]?.gain.value).toBe(1.1)
    expect(context.gains[4]?.gain.value).toBeCloseTo(1.995, 2)
    const gains = context.filters.map(
      (filter) => (filter.gain as { value: number }).value
    )
    expect(gains[5]).toBe(-5)
    expect(gains[10]).toBe(4)
    expect(context.gains[5]).toMatchObject({
      channelCount: 1,
      channelCountMode: 'explicit',
    })
    expect(context.panners[0]?.pan.value).toBe(0.5)
    const night = context.compressors[0] as Record<string, { value: number }>
    expect(night.ratio?.value).toBe(8)
    expect(context.gains[6]?.gain.value).toBe(1.4)
  })

  it('turns night mode into pass-through when off', () => {
    const { context, chain } = rig()
    chain.getContext()
    const [night, limiter] = context.compressors as Record<
      string,
      { value: number }
    >[]
    expect(night?.ratio?.value).toBe(1)
    expect(context.gains[6]?.gain.value).toBe(1)
    expect(limiter?.ratio?.value).toBe(20)
    expect(context.gains[5]?.channelCount).toBe(2)
  })

  it('closes the context and builds a new one afterwards', () => {
    const { context, chain } = rig()
    chain.getContext()
    chain.close()
    expect(context.close).toHaveBeenCalled()
    chain.close()
    chain.getContext()
    expect(context.createBiquadFilter).toHaveBeenCalledTimes(22)
  })

  it('does not apply to a context that is not there', () => {
    const { context, chain } = rig()
    chain.apply(DEFAULT_AUDIO)
    expect(context.createGain).not.toHaveBeenCalled()
  })
})

describe('route', () => {
  it('wraps an element once: source, its volume, then the kind gain', async () => {
    const { context, chain } = rig()
    const audio = element()
    audio.volume = 0.4
    const [first, second] = await Promise.all([
      chain.route(audio, 'anime'),
      chain.route(audio, 'anime'),
    ])
    expect(second).toBe(first)
    expect(await chain.route(audio, 'anime')).toBe(first)
    expect(context.createMediaElementSource).toHaveBeenCalledTimes(1)
    expect(audio.volume).toBe(1)
    const volume = context.gains.at(-1)
    expect(volume?.gain.value).toBe(0.4)
    expect(target(volume)).toBe(chain.input('anime'))
    first?.setVolume(0.7)
    expect(volume?.gain.value).toBe(0.7)
  })

  it('evens out what it plays, and stops with the preference', async () => {
    vi.useFakeTimers()
    const { context, chain } = rig()
    const audio = element()
    const route = await chain.route(audio, 'anime')
    const normalizer = context.gains.at(-2)
    const lastGain = () =>
      normalizer?.gain.linearRampToValueAtTime.mock.lastCall?.[0]
    route?.normalize(5114)
    // Episodes are expected at -21 LUFS: 3 dB under the target.
    expect(lastGain()).toBeCloseTo(10 ** (3 / 20))
    await audio.play()
    chain.apply({ ...DEFAULT_AUDIO, normalize: false })
    vi.advanceTimersByTime(400)
    expect(lastGain()).toBe(1)
    chain.apply(DEFAULT_AUDIO)
    vi.advanceTimersByTime(400)
    expect(lastGain()).toBeCloseTo(10 ** (3 / 20))
    audio.pause()
    expect(vi.getTimerCount()).toBe(0)
    vi.useRealTimers()
  })

  it('leaves an element of another origin alone, and tries again later', async () => {
    vi.stubGlobal('location', {
      href: 'https://anidev.app/',
      origin: 'https://anidev.app',
    })
    const { context, chain } = rig()
    const audio = element('https://cdn.example/clip.mp4')
    expect(await chain.route(audio, 'anime')).toBeUndefined()
    expect(context.createMediaElementSource).not.toHaveBeenCalled()
    ;(audio as unknown as FakeAudio).src = '/api/stream/a.m3u8'
    expect(await chain.route(audio, 'anime')).toBeDefined()
  })

  it('leaves the element alone when the context does not run', async () => {
    const { context, chain } = rig()
    context.resume = vi.fn(async () => {}) as never
    expect(await chain.route(element(), 'music')).toBeUndefined()
    expect(context.createMediaElementSource).not.toHaveBeenCalled()
  })

  it('leaves the element alone when wrapping fails', async () => {
    const { context, chain } = rig()
    context.createMediaElementSource.mockImplementation(() => {
      throw new Error('InvalidStateError')
    })
    expect(await chain.route(element(), 'music')).toBeUndefined()
  })

  it('leaves the element alone without Web Audio', async () => {
    const chain = createAudioChain(() => {
      throw new Error('no AudioContext')
    })
    expect(await chain.route(element(), 'music')).toBeUndefined()
  })
})
