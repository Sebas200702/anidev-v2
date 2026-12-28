/**
 * Unit tests for CSS-only cast language switching and media gallery filtering.
 *
 * @module domains/anime/__tests__/components/anime-gallery-cast-script
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { buildCastLanguageCss } from '@anime/components/anime-cast/helpers'
import { describe, expect, it } from 'vitest'

const read = (path: string) =>
  readFileSync(resolve(process.cwd(), path), 'utf8')

describe('buildCastLanguageCss', () => {
  it('generates :has() rules hiding non-selected voice blocks per language', () => {
    const css = buildCastLanguageCss([
      { id: 'japanese' },
      { id: 'english' },
      { id: 'invalid id!' },
    ])
    expect(css).toContain(
      '[data-cast]:has([data-cast-language="japanese"]:checked) [data-cast-voice]:not([data-cast-voice="japanese"])'
    )
    expect(css).toContain(
      '[data-cast]:has([data-cast-language="english"]:checked) [data-cast-voice]:not([data-cast-voice="english"])'
    )
    expect(css).not.toContain('invalid')
    expect(css).toContain('{display:none}')
  })

  it('returns an empty string when no valid languages are provided', () => {
    expect(buildCastLanguageCss([])).toBe('')
  })
})

describe('CSS-only cast and gallery templates', () => {
  it('removes client scripts from AnimeCast and VoiceActors', () => {
    const animeCast = read(
      'src/domains/anime/components/anime-cast/anime-cast.astro'
    )
    const voiceActors = read(
      'src/domains/people/components/voice-actors/voice-actors.astro'
    )
    expect(animeCast).not.toContain('<script')
    // The cast filters by links: each request renders one dub language.
    expect(animeCast).toContain('href={buildCastHref(')
    expect(voiceActors).not.toContain('<script')
    expect(voiceActors).toContain('type="radio"')
  })

  it('filters AnimeMediaGallery tiles with radio inputs and CSS :has()', () => {
    const gallery = read(
      'src/domains/anime/components/anime-media-gallery/anime-media-gallery.astro'
    )
    expect(gallery).toContain('type="radio"')
    const css = read('src/styles/media-gallery.css')
    expect(css).toContain('[data-media-filter="videos"]:checked')
    expect(css).toContain('display: none;')
  })
})
