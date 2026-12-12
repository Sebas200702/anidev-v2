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

describe('YouTubeEngine commands', () => {
  it('maps pause, seek, rate and volume to embed commands', async () => {
    const { fake, engine } = await startPlaying()
    engine.pause()
    engine.seek(42)
    engine.setRate(1.5)
    engine.setVolume(0.5)
    engine.setVolume(0)
    expect(fake.commands()).toEqual([
      { event: 'command', func: 'pauseVideo', args: [] },
      { event: 'command', func: 'seekTo', args: [42, true] },
      { event: 'command', func: 'setPlaybackRate', args: [1.5] },
      { event: 'command', func: 'setVolume', args: [50] },
      { event: 'command', func: 'setVolume', args: [0] },
      { event: 'command', func: 'mute', args: [] },
    ])
  })

  it('unmutes when volume rises again', async () => {
    const { fake, engine } = await startPlaying()
    engine.setVolume(0)
    fake.posted.length = 0
    engine.setVolume(0.8)
    expect(fake.commands().map((command) => command.func)).toEqual([
      'unMute',
      'setVolume',
    ])
  })

  it('fades volume in steps and stops at the target', async () => {
    vi.useFakeTimers()
    const { fake, engine } = await startPlaying()
    engine.fadeTo(0, 200)
    vi.advanceTimersByTime(1000)
    const volumes = fake
      .commands()
      .filter((command) => command.func === 'setVolume')
      .map((command) => command.args?.[0])
    expect(volumes).toEqual([75, 50, 25, 0])
  })

  it('stops reacting after destroy', async () => {
    const { fake, engine, events } = await startPlaying()
    engine.destroy()
    expect(fake.frame.remove).toHaveBeenCalled()
    expect(fake.isListening()).toBe(false)
    fake.receive({ event: 'onStateChange', info: 0 })
    expect(events).not.toContainEqual({ type: 'ended' })
  })
})

describe('YouTubeEngine settings chosen before the first play', () => {
  it('applies volume and rate once the embed is ready', async () => {
    const ctx = await setup()
    ctx.engine.setVolume(0.4)
    ctx.engine.setRate(2)
    const playing = ctx.engine.play()
    ctx.fake.load()
    ctx.fake.receive({ event: 'onReady' })
    await playing
    expect(ctx.fake.commands().map((c) => [c.func, c.args])).toEqual([
      ['setVolume', [40]],
      ['setPlaybackRate', [2]],
      ['playVideo', []],
    ])
  })
})
