/**
 * The music video fades with the crossfade: the outgoing picture dissolves
 * out while the incoming one dissolves in over it, never a black cut.
 *
 * @module domains/player/__tests__/engines/audio-engine-picture-fade
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createMusicRig,
  videoItem,
} from '@player/__tests__/helpers/music-engine'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('music engine picture fade', () => {
  it('dissolves the incoming video in over the outgoing one', async () => {
    const { engine, video, loadItem } = createMusicRig()
    const animate = vi.fn()
    Object.assign(video, { animate, getAnimations: () => [] })
    engine.fadeTo?.(0, 0)
    await loadItem(videoItem())
    expect(video.style.opacity).toBe('0')
    // A script animation, not a CSS transition: the player island is moved
    // between documents when a player page follows the next track, and a
    // move cancels CSS transitions mid-fade.
    engine.fadeTo?.(1, 4000)
    expect(video.style.opacity).toBe('1')
    expect(animate).toHaveBeenLastCalledWith(
      [{ opacity: '0' }, { opacity: '1' }],
      { duration: 4000, easing: 'linear' }
    )
  })

  it('keeps the outgoing picture under the incoming one, never a gap', async () => {
    const { engine, video, loadItem } = createMusicRig()
    await loadItem(videoItem())
    engine.fadeTo?.(0, 6000)
    // Fading it out too left only the page behind whenever the incoming
    // video had no frame yet: the black gap.
    expect(video.style.opacity).not.toBe('0')
  })

  it('shows the picture again when a faded engine gets its volume back', async () => {
    const { engine, video, loadItem } = createMusicRig()
    await loadItem(videoItem())
    engine.fadeTo?.(0, 0)
    engine.setVolume(0.8)
    expect(video.style.opacity).toBe('1')
  })

  it('hides a warming engine whose video did not exist yet', async () => {
    const { engine, video, loadItem } = createMusicRig()
    engine.fadeTo?.(0, 0)
    await loadItem(videoItem())
    expect(video.style.opacity).toBe('0')
  })

  it('backs the video only once it has a frame, so letterboxing stays dark', async () => {
    const { video, loadItem } = createMusicRig()
    await loadItem(videoItem())
    expect(video.classList.contains('bg-surface')).toBe(true)
    video.emit('emptied')
    expect(video.classList.contains('bg-surface')).toBe(false)
  })

  it('keeps the picture when the volume is muted', async () => {
    const { engine, video, loadItem } = createMusicRig()
    await loadItem(videoItem())
    engine.setVolume(0)
    expect(video.style.opacity).not.toBe('0')
  })
})
