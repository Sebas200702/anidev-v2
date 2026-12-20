/**
 * The music video shows the spinner while it buffers or switches.
 *
 * @module domains/player/__tests__/components/music-video-busy
 */
import {
  MusicBufferingOverlay,
  isMusicBusy,
} from '@player/components/MusicVideoSurface'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

describe('music video busy overlay', () => {
  it('is busy while buffering or switching', () => {
    expect(isMusicBusy({ isBuffering: true, isSwitching: false })).toBe(true)
    expect(isMusicBusy({ isBuffering: false, isSwitching: true })).toBe(true)
    expect(isMusicBusy({ isBuffering: false, isSwitching: false })).toBe(false)
  })

  it('renders the spinner only when busy', () => {
    expect(renderToStaticMarkup(<MusicBufferingOverlay isBusy />)).toContain(
      'data-music-buffering'
    )
    expect(renderToStaticMarkup(<MusicBufferingOverlay isBusy={false} />)).toBe(
      ''
    )
  })
})
