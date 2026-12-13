/**
 * The layout box of a lyric line does not depend on whether it is sung, so
 * activating a line cannot move its neighbours.
 *
 * @module domains/player/__tests__/components/lyrics-line-layout
 */
import { LyricsLine } from '@player/components/LyricsStage/LyricsLine'
import type { LyricLineState } from '@player/components/LyricsStage/LyricsLine'
import { lyricLinesFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

const render = (state: LyricLineState, loading: string[] = []) =>
  renderToStaticMarkup(
    <LyricsLine
      lines={lyricLinesFixture}
      index={1}
      state={state}
      layers={['original', 'es', 'en']}
      loadingLayers={loading}
    />
  )

const strip = (html: string) =>
  html
    .replace(/data-(active|state)="[^"]*"/g, '')
    .replace(/aria-current="true"/, '')
    .replace(/\s+/g, ' ')

describe('LyricsLine layout stability', () => {
  it('renders identical markup for the sung and the other lines', () => {
    expect(strip(render('active'))).toBe(strip(render('next')))
    expect(strip(render('past'))).toBe(strip(render('next')))
  })

  it('has no size or padding utility that depends on the state', () => {
    for (const state of ['active', 'past', 'next'] as const)
      expect(render(state)).not.toMatch(/text-\[|text-(xl|2xl|lg|sm)|leading-/)
  })

  it('exposes the state for the stylesheet to scale and tint', () => {
    expect(render('active')).toContain('data-state="active"')
    expect(render('past')).toContain('data-state="past"')
  })

  it('keeps one translation row per layer, skeleton included', () => {
    expect(render('next')).toContain('lyric-tr')
    expect(render('next', ['en'])).toContain('data-lyric-skeleton')
  })
})
