/**
 * Regression: the lyrics style panel must never collapse inside the karaoke
 * header (it once anchored to the 56 px header and showed only its title).
 *
 * @module domains/player/__tests__/components/lyrics-style-panel-layout
 */
import { KaraokeHeader } from '@player/components/LyricsStage/KaraokeHeader'
import { LyricsStylePanel } from '@player/components/LyricsStage/LyricsStylePanel'
import { DEFAULT_LYRICS_STYLE } from '@player/services/lyrics'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const noop = vi.fn()

describe('lyrics style panel layout', () => {
  it('renders its body with a viewport-relative cap and own scroll', () => {
    const html = renderToStaticMarkup(
      <LyricsStylePanel
        style={DEFAULT_LYRICS_STYLE}
        onChange={noop}
        onReset={noop}
        onClose={noop}
      />
    )
    expect(html).toContain('data-lyrics-style-panel')
    expect(html).toContain('w-[22rem]')
    expect(html).toContain('overflow-y-auto')
    expect(html).toContain('Reset')
    expect(html).toContain('lyric-main')
    const root = html.slice(0, html.indexOf('>'))
    expect(root).not.toMatch(/[\s"]h-(\d|\[|full)/)
  })

  it('keeps the header unpositioned so the panel anchors to the stage', () => {
    const html = renderToStaticMarkup(
      <KaraokeHeader title="T" onClose={noop} />
    )
    expect(html).not.toMatch(
      /<header[^>]*class="[^"]*\b(relative|absolute|fixed|overflow)/
    )
  })
})
