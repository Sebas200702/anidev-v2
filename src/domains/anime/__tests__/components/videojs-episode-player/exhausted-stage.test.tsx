/**
 * Unit tests for the exhausted stage: next kind is offered, never auto-picked.
 *
 * @module domains/anime/__tests__/components/videojs-episode-player/exhausted-stage
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ExhaustedStage } from '@anime/components/videojs-episode-player/exhausted-stage'
import type { PlaybackLanguageOption } from '@anime/components/videojs-episode-player/language-options'

const languages: PlaybackLanguageOption[] = [
  { kind: 'sub', language: 'es', label: 'Español', sources: [1] },
  { kind: 'hardsub', language: 'es', label: 'Español', sources: [2] },
  { kind: 'dub', language: 'es-419', label: 'Español (LA)', sources: [3] },
]

const render = (selectedKey: string) =>
  renderToStaticMarkup(
    createElement(ExhaustedStage, {
      languages,
      selectedKey,
      onSelect: () => {},
      onRetry: () => {},
    })
  )

describe('ExhaustedStage', () => {
  it('keeps Reintentar and highlights the next kind of the same language', () => {
    const html = render('sub:es')
    expect(html).toContain('Reintentar')
    expect(html).toMatch(
      /data-next-kind[^>]*>Probar Subtitulado · Español · integrados/
    )
  })

  it('moves from hardsub to the dub', () => {
    expect(render('hardsub:es')).toMatch(/data-next-kind[^>]*>Probar Doblado/)
  })

  it('never offers the exhausted option itself', () => {
    expect(render('sub:es')).not.toMatch(/>Subtitulado · Español</)
  })
})
