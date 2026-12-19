import { describe, expect, it } from 'vitest'
import { YouTubeEngine } from '@player/engines/youtube'
import type { EngineEvent } from '@player/types'
import {
  createFakeYouTube,
  makeTrailer,
} from '@player/__tests__/helpers/youtube'

const surface = {} as HTMLElement
const signal = new AbortController().signal

const start = async () => {
  const fake = createFakeYouTube()
  const engine = new YouTubeEngine(fake.environment)
  const events: EngineEvent[] = []
  engine.attach(surface)
  await engine.load(makeTrailer(), { signal })
  const playing = engine.play()
  fake.load()
  fake.receive({ event: 'onReady' })
  await playing
  engine.subscribe((event) => events.push(event))
  fake.posted.length = 0
  return { fake, engine, events }
}

describe('YouTubeEngine details', () => {
  it('reads the offered speeds and the quality the embed reports', async () => {
    const { fake, engine, events } = await start()
    fake.receive({
      event: 'infoDelivery',
      info: {
        availablePlaybackRates: [0.5, 1, 1.5],
        playbackQuality: 'hd720',
      },
    })
    expect(engine.getSnapshot()).toMatchObject({
      rates: [0.5, 1, 1.5],
      qualityHeight: 720,
    })
    expect(events).toEqual([{ type: 'infochange' }])
  })

  it('does not repeat infochange when nothing changed', async () => {
    const { fake, events } = await start()
    const info = { availablePlaybackRates: [1], playbackQuality: 'large' }
    fake.receive({ event: 'infoDelivery', info })
    fake.receive({ event: 'infoDelivery', info })
    expect(events.filter((e) => e.type === 'infochange')).toHaveLength(1)
  })

  it('lists caption tracks when the embed offers them', async () => {
    const { fake, engine } = await start()
    fake.receive({
      event: 'infoDelivery',
      info: {
        captionTracks: [
          { languageCode: 'es', displayName: 'Español' },
          { languageCode: 'es', displayName: 'Español', kind: 'asr' },
        ],
      },
    })
    expect(engine.getSnapshot().captions?.tracks).toEqual([
      { languageCode: 'es', label: 'Español', isAuto: false },
      { languageCode: 'es', label: 'Español', isAuto: true },
    ])
  })

  it('turns captions on for a language and off again', async () => {
    const { fake, engine } = await start()
    engine.setCaptions?.('es')
    expect(fake.commands()).toEqual([
      { event: 'command', func: 'loadModule', args: ['captions'] },
      {
        event: 'command',
        func: 'setOption',
        args: ['captions', 'track', { languageCode: 'es' }],
      },
    ])
    expect(engine.getSnapshot().captions?.active).toBe('es')
    fake.posted.length = 0
    engine.setCaptions?.(null)
    expect(fake.commands()).toEqual([
      { event: 'command', func: 'unloadModule', args: ['captions'] },
    ])
    expect(engine.getSnapshot().captions?.active).toBeUndefined()
  })
})
