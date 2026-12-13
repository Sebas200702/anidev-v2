/**
 * Static-markup tests for the music tickets and the lyric view.
 *
 * @module domains/player/__tests__/components/music-surfaces
 */
import { LyricsStageView } from '@player/components/LyricsStage'
import { MusicTickets } from '@player/components/MusicTickets'
import { lyricsStageFixture, musicTicketsFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const noop = vi.fn()

const tickets = (change: object = {}) =>
  renderToStaticMarkup(
    <MusicTickets
      {...musicTicketsFixture}
      {...change}
      onMode={noop}
      onVersion={noop}
      onResolution={noop}
      onCrossfade={noop}
      onToggleLyrics={noop}
      onToggleNormalize={noop}
    />
  )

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

describe('MusicTickets', () => {
  it('offers mode, version, lyrics, crossfade and normalisation in audio mode', () => {
    const html = tickets()
    for (const label of [
      'Audio',
      'Video',
      'Version',
      'Lyrics',
      'Crossfade',
      'Normalize',
    ])
      expect(html).toContain(label)
    expect(html).not.toContain('Quality')
  })

  it('adds the quality ticket in video mode and drops the lyrics one', () => {
    const html = tickets({ mode: 'video' })
    expect(html).toContain('Quality')
    expect(html).toContain('720p')
    expect(html).not.toContain('Lyrics')
  })

  it('disables VIDEO with the reason when the track has no video', () => {
    expect(tickets({ hasVideo: false })).toContain('This track has no video')
  })

  it('hides version and quality menus when there is a single choice', () => {
    const html = tickets({
      versions: [1],
      resolutions: ['720p'],
      mode: 'video',
    })
    expect(html).not.toContain('Version')
    expect(html).not.toContain('Quality')
  })
})

describe('LyricsStageView', () => {
  it('marks the active line and shows the layers that are on', () => {
    const html = stage()
    expect(html).toContain('aria-current="true"')
    expect(html).toContain('data-lyric-word')
    expect(html).toContain('romaji de la línea activa')
    expect(html).toContain('Lyrics offset')
  })

  it('shows plain unsynced text with no offset', () => {
    const html = stage({ isSynced: false, activeIndex: -1 })
    expect(html).toContain('Not synced')
    expect(html).not.toContain('role="status"')
    expect(html).not.toContain('Lyrics offset')
    expect(html).not.toContain('data-lyric-word')
  })

  it('never shows a loader once the lines are available', () => {
    const html = stage({ isPending: true })
    expect(html).not.toContain('Syncing')
    expect(html).not.toContain('animate-spin')
    expect(html).toContain('aria-current="true"')
  })

  it('titles the language toggles the track has no data for', () => {
    const html = stage({ lines: [{ timeMs: 0, text: 'a' }] })
    expect(html).toContain('title="No Romaji lyrics for this song"')
    expect(html).toContain('title="No Spanish lyrics for this song"')
    expect(html).not.toContain('title="No Original lyrics')
  })

  it('shows the empty and the error states in product language', () => {
    const empty = stage({ status: 'empty', lines: [] })
    expect(empty).toContain('This track doesn&#x27;t have lyrics yet')
    expect(empty).toContain('Retry')
    expect(stage({ status: 'error', lines: [] })).toContain(
      'Couldn&#x27;t load the lyrics'
    )
    for (const html of [empty, stage({ status: 'error', lines: [] })])
      expect(html).not.toMatch(/api|caché|cache|request|token|timer/i)
  })
})
