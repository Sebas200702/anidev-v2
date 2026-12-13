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
  { kind: 'sub', language: 'es', label: 'Español', sources: ['1.sun.sub'] },
  {
    kind: 'hardsub',
    language: 'es',
    label: 'Español',
    sources: ['2.sun.hardsub'],
  },
  {
    kind: 'dub',
    language: 'es-419',
    label: 'Español (LA)',
    sources: ['3.sun.dub'],
  },
]

const render = (selectedKey: string, options = languages) =>
  renderToStaticMarkup(
    createElement(ExhaustedStage, {
      languages: options,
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

  it('speaks Spanish', () => {
    const html = render('sub:es')
    expect(html).toContain('Ninguna fuente de esta opción se pudo reproducir')
    expect(html).not.toContain('None of the sources')
  })

  it('caps the alternatives and points to the Idioma menu for the rest', () => {
    const many: PlaybackLanguageOption[] = [
      { kind: 'sub', language: 'es', label: 'Español', sources: ['1.sun.sub'] },
      ...Array.from({ length: 28 }, (_, index) => ({
        kind: 'sub' as const,
        language: `x${index}`,
        label: `Idioma ${index}`,
        sources: [`${index + 10}.sun.sub`],
      })),
    ]
    const html = render('sub:es', many)
    // Reintentar + next + at most 3 others.
    expect(html.match(/<button/g)?.length).toBeLessThanOrEqual(5)
    expect(html).toContain('Idioma')
    expect(html).toMatch(/menú Idioma/)
  })

  it('scrolls inside the stage instead of clipping the heading', () => {
    expect(render('sub:es')).toMatch(/overflow-y-auto/)
  })
})
