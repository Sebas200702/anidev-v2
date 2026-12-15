/**
 * Static-markup tests for the lyric view.
 *
 * @module domains/player/__tests__/components/music-surfaces
 */
import { LyricsStageView } from '@player/components/LyricsStage'
import { lyricsStageFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const noop = vi.fn()

const stage = (change: object = {}) =>
  renderToStaticMarkup(
    <LyricsStageView
      {...lyricsStageFixture}
      {...change}
      onSeekLine={noop}
      onToggleLayer={noop}
      onNudge={noop}
      onResetOffset={noop}
      onRetry={noop}
    />
  )

describe('LyricsStageView', () => {
  it('marks the active line and shows the layers that are on', () => {
    const html = stage()
    expect(html).toContain('aria-current="true"')
    expect(html).not.toContain('data-lyric-word')
    expect(html).toContain('romaji de la línea activa')
  })

  it('shows only the lyrics: no toolbar, chips or banners over them', () => {
    for (const html of [
      stage(),
      stage({ isSynced: false, activeIndex: -1 }),
      stage({ isPending: true }),
      stage({ syncQuality: 'partial', onToggleFit: noop }),
    ]) {
      expect(html).not.toContain('Lyrics languages')
      expect(html).not.toContain('Lyrics offset')
      expect(html).not.toMatch(/Synced|Not synced|Syncing|Fit to this version/)
    }
  })

  it('fills words of the active line only when a word plan says so', () => {
    const plan = lyricsStageFixture.lines.map(() => ({
      mode: 'word' as const,
      score: 1,
      words: [{ text: 'Línea', startMs: 4000, endMs: 5000 }],
    }))
    const html = stage({ syncPlan: plan, layers: ['original'] })
    expect(html).toContain('data-lyric-word')
    expect(html).not.toContain('data-lyric-syl')
  })

  it('shows plain unsynced text with no word fill', () => {
    const html = stage({ isSynced: false, activeIndex: -1 })
    expect(html).not.toContain('aria-current="true"')
    expect(html).not.toContain('data-lyric-word')
  })

  it('puts the cover, title and artist · series beside the lyrics when docked (MusicAudio)', () => {
    const html = stage({
      cover: {
        title: 'Idol',
        artist: 'YOASOBI',
        series: '[Oshi no Ko]',
        artworkUrl: '/media/music/1/cover?w=160',
      },
    })
    expect(html).toContain('data-lyrics-cover')
    expect(html).toContain('alt="Cover of Idol"')
    expect(html).toContain('/media/music/1/cover?w=640')
    expect(html).toContain('YOASOBI · [Oshi no Ko]')
  })

  it('keeps the cover and title while lyrics load, fail or are missing', () => {
    const cover = { title: 'Idol', artist: 'YOASOBI', artworkUrl: '/c' }
    for (const status of ['loading', 'empty', 'error'] as const) {
      const html = stage({ status, lines: [], cover })
      expect(html).toContain('data-lyrics-cover')
      expect(html).toContain('Idol')
      // No lyrics to read: phones keep the cover too.
      expect(html).not.toContain('max-sm:hidden')
    }
    expect(stage({ cover })).toContain('max-sm:hidden')
  })

  it('names the song when it has no lyrics (MusicAudio)', () => {
    const html = stage({ status: 'empty', lines: [], trackTitle: 'Idol' })
    expect(html).toContain('>Lyrics<')
    expect(html).toContain('We don’t have the lyrics for “Idol” yet.')
    expect(html).toContain('>Retry<')
  })

  it('shows the empty and the error states in product language', () => {
    const empty = stage({ status: 'empty', lines: [] })
    expect(empty).toContain('We don’t have the lyrics for this song yet.')
    expect(empty).toContain('Retry')
    // A failed lookup reads like a missing song, never "couldn't load".
    const failed = stage({ status: 'error', lines: [], trackTitle: 'Idol' })
    expect(failed).toContain('We don’t have the lyrics for “Idol” yet.')
    expect(failed).not.toContain('Couldn')
    for (const html of [empty, stage({ status: 'error', lines: [] })])
      expect(html).not.toMatch(/api|caché|cache|request|token|timer/i)
  })
})
