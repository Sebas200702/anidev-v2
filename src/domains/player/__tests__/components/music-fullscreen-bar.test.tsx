/**
 * Static-markup test for the fullscreen music bar (music.html FIG. 06).
 *
 * @module domains/player/__tests__/components/music-fullscreen-bar
 */
import { MusicFullscreenBarView } from '@player/components/MusicFullscreenBar'
import { musicFullscreenBarFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const noop = vi.fn()

const bar = (change: object = {}) =>
  renderToStaticMarkup(
    <MusicFullscreenBarView
      {...musicFullscreenBarFixture}
      {...change}
      onToggle={noop}
      onSeek={noop}
      onPrevious={noop}
      onNext={noop}
      onToggleMute={noop}
      onVolume={noop}
      onToggleLyrics={noop}
      onMode={noop}
      onExit={noop}
    />
  )

describe('MusicFullscreenBarView', () => {
  it('offers a volume slider and a lyrics toggle next to the transport', () => {
    const html = bar({ volume: 0.4, isLyricsVisible: true })
    expect(html).toContain('aria-label="Volume"')
    expect(html).toContain('value="0.4"')
    expect(html).toContain('aria-label="Lyrics"')
    expect(html).toContain('aria-pressed="true"')
  })

  it('shows the slider at zero while muted', () => {
    expect(bar({ isMuted: true, volume: 0.4 })).toContain('value="0"')
  })
})
