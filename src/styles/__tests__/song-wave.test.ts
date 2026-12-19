/**
 * @module styles/__tests__/song-wave
 *
 * The list row's waveform animates only while the card's song plays (full
 * playback or the 30 s preview), driven by `aria-pressed` on its buttons.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const read = (path: string) =>
  readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')

const css = read('../song-wave.css')

describe('song waveform animation', () => {
  it('is imported by the waveform component, not the global stylesheet', () => {
    expect(read('../global.css')).not.toContain('./song-wave.css')
    expect(
      read(
        '../../domains/search/components/search-song-card/song-waveform.astro'
      )
    ).toContain('@styles/song-wave.css')
  })

  it('animates the bars only while a button of the card is pressed', () => {
    expect(css).toMatch(
      /\[data-theme-card\]:has\(\[aria-pressed="true"\]\)[^{]*\.song-wave-bar\s*\{[^}]*animation:[^}]*song-wave/
    )
  })

  it('keeps the bars still for reduced motion', () => {
    expect(css).toContain('prefers-reduced-motion: no-preference')
  })

  it('staggers bars from the --wave-index property and uses no hex', () => {
    expect(css).toContain('var(--wave-index')
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,6}\b/)
  })

  it('marks every waveform bar with the animated class', () => {
    const astro = read(
      '../../domains/search/components/search-song-card/song-waveform.astro'
    )
    expect(astro).toContain('song-wave-bar')
    expect(astro).toContain('--wave-index')
  })
})
