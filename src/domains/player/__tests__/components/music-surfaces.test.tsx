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
      'Versión',
      'Letra',
      'Fundido',
      'Normalizar',
    ])
      expect(html).toContain(label)
    expect(html).not.toContain('Calidad')
  })

  it('adds the quality ticket in video mode and drops the lyrics one', () => {
    const html = tickets({ mode: 'video' })
    expect(html).toContain('Calidad')
    expect(html).toContain('720p')
    expect(html).not.toContain('Letra')
  })

  it('disables VIDEO with the reason when the track has no video', () => {
    expect(tickets({ hasVideo: false })).toContain('Este tema no tiene video')
  })

  it('hides version and quality menus when there is a single choice', () => {
    const html = tickets({
      versions: [1],
      resolutions: ['720p'],
      mode: 'video',
    })
    expect(html).not.toContain('Versión')
    expect(html).not.toContain('Calidad')
  })
})

describe('LyricsStageView', () => {
  it('marks the active line and shows the layers that are on', () => {
    const html = stage()
    expect(html).toContain('aria-current="true"')
    expect(html).toContain('data-lyric-word')
    expect(html).toContain('romaji de la línea activa')
    expect(html).toContain('Desfase')
  })

  it('shows plain unsynced text with no offset', () => {
    const html = stage({ isSynced: false, activeIndex: -1 })
    expect(html).toContain('Letra sin sincronizar')
    expect(html).not.toContain('Desfase')
    expect(html).not.toContain('data-lyric-word')
  })

  it('shows the aligning note, the empty and the error states in product language', () => {
    expect(stage({ isPending: true })).toContain('Sincronizando letras…')
    const empty = stage({ status: 'empty', lines: [] })
    expect(empty).toContain('Este tema todavía no tiene letra')
    expect(empty).toContain('Reintentar')
    expect(stage({ status: 'error', lines: [] })).toContain(
      'No se pudo cargar la letra'
    )
    for (const html of [empty, stage({ status: 'error', lines: [] })])
      expect(html).not.toMatch(/api|caché|cache|request|token|timer/i)
  })
})
