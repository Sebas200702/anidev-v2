import { YouTubeEngine } from '@player/engines/youtube'
import { describe, expect, it } from 'vitest'
import {
  createFakeYouTube,
  makeTrailer,
} from '@player/__tests__/helpers/youtube'

const surface = {} as HTMLElement
const signal = new AbortController().signal

const start = async (scale: { value: number }) => {
  const fake = createFakeYouTube()
  const engine = new YouTubeEngine(fake.environment, () => scale.value)
  engine.attach(surface)
  await engine.load(makeTrailer(), { signal })
  const playing = engine.play()
  fake.load()
  fake.receive({ event: 'onReady' })
  await playing
  fake.posted.length = 0
  return { fake, engine }
}

const volumes = (fake: Awaited<ReturnType<typeof start>>['fake']) =>
  fake
    .commands()
    .filter((command) => command.func === 'setVolume')
    .map((command) => command.args?.[0])

describe('trailer volume from the preferences', () => {
  it('multiplies the volume by what the preferences allow', async () => {
    const { fake, engine } = await start({ value: 0.5 })
    engine.setVolume(0.8)
    expect(volumes(fake)).toEqual([40])
  })

  it('sends the volume again when the preferences change', async () => {
    const scale = { value: 1 }
    const { fake, engine } = await start(scale)
    engine.refreshVolume()
    expect(volumes(fake)).toEqual([])
    scale.value = 0.5
    engine.refreshVolume()
    expect(volumes(fake)).toEqual([50])
  })
})
