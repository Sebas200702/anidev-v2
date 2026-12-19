// @vitest-environment happy-dom
/**
 * Music in video mode: a click on the picture toggles playback, as on an
 * episode (a double click goes fullscreen).
 *
 * @module domains/player/__tests__/components/music-video-surface
 */
import { act } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { mount } from '@player/__tests__/helpers/mount'

const toggle = vi.hoisted(() => vi.fn())
vi.mock('@player/services/coordinator', () => ({
  playbackControls: { toggle },
}))
vi.mock('@player/components/MediaShell/browser', () => ({
  toggleFullscreen: vi.fn(),
}))

const { MusicVideoSurface } = await import(
  '@player/components/MusicVideoSurface'
)

describe('MusicVideoSurface', () => {
  it('toggles playback from a press on the picture', () => {
    const target = document.createElement('div')
    document.body.append(target)
    mount(<MusicVideoSurface target={target} />)
    const surface = target.querySelector<HTMLButtonElement>(
      '[aria-label="Play or pause"]'
    )
    expect(surface).not.toBeNull()
    // Keyboard activation (detail 0) fires at once.
    act(() => surface?.click())
    expect(toggle).toHaveBeenCalledOnce()
  })

  it('leaves the taps to the touch controls in fullscreen on a phone', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    const target = document.createElement('div')
    mount(<MusicVideoSurface target={target} isFullscreen />)
    expect(target.querySelector('[aria-label="Play or pause"]')).toBeNull()
    vi.unstubAllGlobals()
  })
})
