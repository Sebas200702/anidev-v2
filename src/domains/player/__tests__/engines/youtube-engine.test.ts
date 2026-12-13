import { afterEach, describe, expect, it, vi } from 'vitest'
import { YouTubeEngine } from '@player/engines/youtube'
import type { EngineEvent } from '@player/types'
import { createFakeYouTube, makeTrailer } from '../helpers/youtube'

const surface = {} as HTMLElement
const signal = new AbortController().signal

const setup = async (item = makeTrailer()) => {
  const fake = createFakeYouTube()
  const engine = new YouTubeEngine(fake.environment)
  const events: EngineEvent[] = []
  engine.subscribe((event) => events.push(event))
  engine.attach(surface)
  await engine.load(item, { signal })
  return { fake, engine, events }
}

type Context = Awaited<ReturnType<typeof setup>>

/** Plays, completes the embed handshake and clears recorded traffic. */
const startPlaying = async (): Promise<Context> => {
  const ctx = await setup()
  const playing = ctx.engine.play()
  ctx.fake.load()
  ctx.fake.receive({ event: 'onReady' })
  await playing
  ctx.fake.posted.length = 0
  ctx.events.length = 0
  return ctx
}

afterEach(() => vi.useRealTimers())

describe('YouTubeEngine facade', () => {
  it('creates no iframe and listens to nothing before the first play', async () => {
    const { fake, engine } = await setup()
    expect(fake.createFrame).not.toHaveBeenCalled()
    expect(fake.isListening()).toBe(false)
    expect(engine.getSnapshot().status).toBe('ready')
  })

  it('declares no quality, PiP or cast', async () => {
    const { engine } = await setup()
    expect(engine.capabilities).toMatchObject({
      quality: false,
      pip: false,
      cast: false,
    })
  })

  it('builds the nocookie embed on first play with the start time', async () => {
    const { fake, engine } = await setup(makeTrailer('dQw4w9WgXcQ', 30))
    void engine.play()
    const [src, host] = fake.createFrame.mock.calls[0] ?? []
    const url = new URL(src ?? '')
    expect(url.origin + url.pathname).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
    )
    expect(Object.fromEntries(url.searchParams)).toEqual({
      enablejsapi: '1',
      controls: '0',
      disablekb: '1',
      rel: '0',
      iv_load_policy: '3',
      fs: '0',
      modestbranding: '1',
      playsinline: '1',
      origin: 'https://anidev.test',
      start: '30',
    })
    expect(host).toBe(surface)
  })

  it('prefers the load startAt over the payload start', async () => {
    const fake = createFakeYouTube()
    const engine = new YouTubeEngine(fake.environment)
    engine.attach(surface)
    await engine.load(makeTrailer('dQw4w9WgXcQ', 30), { signal, startAt: 12 })
    void engine.play()
    const src = fake.createFrame.mock.calls[0]?.[0] ?? ''
    expect(new URL(src).searchParams.get('start')).toBe('12')
  })

  it.each([
    [0, 15, '15'],
    [42, 15, '42'],
    [0, undefined, null],
  ])(
    'resolves startAt %s with payload start %s to %s',
    async (startAt, payloadStart, expected) => {
      const fake = createFakeYouTube()
      const engine = new YouTubeEngine(fake.environment)
      engine.attach(surface)
      await engine.load(makeTrailer('dQw4w9WgXcQ', payloadStart), {
        signal,
        startAt,
      })
      void engine.play()
      const src = fake.createFrame.mock.calls[0]?.[0] ?? ''
      expect(new URL(src).searchParams.get('start')).toBe(expected)
    }
  )

  it('reuses the iframe on later plays', async () => {
    const ctx = await startPlaying()
    await ctx.engine.play()
    expect(ctx.fake.createFrame).toHaveBeenCalledTimes(1)
  })
})

describe('YouTubeEngine messaging', () => {
  it('sends the handshake on load and flushes play after onReady', async () => {
    const ctx = await setup()
    const playing = ctx.engine.play()
    ctx.fake.load()
    expect(ctx.fake.posted[0]?.event).toBe('listening')
    expect(ctx.fake.commands()).toEqual([])
    ctx.fake.receive({ event: 'onReady' })
    await playing
    expect(ctx.fake.commands()).toEqual([
      { event: 'command', func: 'playVideo', args: [] },
    ])
    expect(ctx.events).toContainEqual({ type: 'ready' })
  })

  it('ignores messages from another origin, source or format', async () => {
    const ctx = await setup()
    void ctx.engine.play()
    ctx.fake.receive({ event: 'onReady' }, { origin: 'https://evil.test' })
    ctx.fake.receive({ event: 'onReady' }, { source: {} })
    ctx.fake.receive({ event: 'onReady' }, { data: 'not json' })
    expect(ctx.events).toEqual([])
    expect(ctx.fake.commands()).toEqual([])
  })

  it('reads position, duration and status from the embed', async () => {
    const ctx = await startPlaying()
    ctx.fake.receive({
      event: 'infoDelivery',
      info: {
        currentTime: 12.5,
        duration: 90,
        videoLoadedFraction: 0.5,
        playerState: 1,
      },
    })
    expect(ctx.engine.getSnapshot()).toMatchObject({
      position: 12.5,
      duration: 90,
      buffered: 45,
      status: 'playing',
    })
    expect(ctx.events).toContainEqual({ type: 'timeupdate' })
    ctx.fake.receive({ event: 'onStateChange', info: 2 })
    expect(ctx.engine.getSnapshot().status).toBe('paused')
  })

  it('emits ended on player state 0', async () => {
    const ctx = await startPlaying()
    ctx.fake.receive({ event: 'onStateChange', info: 0 })
    expect(ctx.engine.getSnapshot().status).toBe('ended')
    expect(ctx.events).toContainEqual({ type: 'ended' })
  })

  it('reports a fatal error on onError', async () => {
    const ctx = await startPlaying()
    ctx.fake.receive({ event: 'onError', info: 150 })
    expect(ctx.engine.getSnapshot().status).toBe('error')
    expect(ctx.events).toContainEqual({
      type: 'error',
      message: "This trailer can't be played right now.",
      fatal: true,
    })
  })
})
