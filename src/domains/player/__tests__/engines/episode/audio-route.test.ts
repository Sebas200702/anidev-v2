import { createVideoAudio } from '@player/engines/episode/audio-route'
import { describe, expect, it, vi } from 'vitest'

const setup = (route: unknown) => {
  const video = { volume: 1 } as HTMLVideoElement
  const chain = { route: vi.fn(async () => route) }
  const sound = createVideoAudio(video, chain as never)
  return { video, chain, sound }
}

describe('createVideoAudio', () => {
  it('sends the volume to the chain once the video went through it', async () => {
    const route = { setVolume: vi.fn(), normalize: vi.fn() }
    const { video, chain, sound } = setup(route)
    await sound.connect()
    await sound.connect()
    sound.setVolume(0.3)
    expect(chain.route).toHaveBeenCalledWith(video, 'anime')
    expect(route.setVolume).toHaveBeenCalledWith(0.3)
    expect(video.volume).toBe(1)
  })

  it('names the anime, before and after the chain has the video', async () => {
    const route = { setVolume: vi.fn(), normalize: vi.fn() }
    const { sound } = setup(route)
    sound.setAnime(1)
    await sound.connect()
    expect(route.normalize).toHaveBeenLastCalledWith(1)
    sound.setAnime(2)
    expect(route.normalize).toHaveBeenLastCalledWith(2)
  })

  it('keeps the volume on the element when the chain cannot take it', async () => {
    const { video, sound } = setup(undefined)
    await sound.connect()
    sound.setVolume(0.3)
    expect(video.volume).toBe(0.3)
  })
})
