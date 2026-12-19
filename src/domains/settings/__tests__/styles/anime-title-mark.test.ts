/**
 * "Anime titles as": the logos and their text fallbacks carry the marks the
 * stylesheet switches on `html[data-anime-title="text"]`.
 *
 * @module domains/settings/__tests__/styles/anime-title-mark
 */
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const read = (path: string) => readFileSync(path, 'utf8')
const css = read('src/styles/settings-display.css')
const header = read(
  'src/domains/anime/components/anime-carousel/carousel-item/carousel-item-header.astro'
)
const banner = read(
  'src/domains/anime/components/anime-feature-banner/anime-feature-banner.astro'
)
const hero = read('src/domains/anime/components/anime-hero/anime-hero.astro')

it('hides the logos and shows the text title only in text mode', () => {
  expect(css).toMatch(
    /:root\[data-anime-title="text"\]\s+\[data-title-logo\]\s*\{[^}]*display:\s*none/
  )
  expect(css).toMatch(/\[data-title-fallback\]\s*\{[^}]*display:\s*none/)
  expect(css).toMatch(
    /:root\[data-anime-title="text"\]\s+\[data-title-fallback\]\s*\{[^}]*display:\s*(block|flex)/
  )
})

it('marks the carousel logo and its text title', () => {
  expect(header).toContain('data-title-logo')
  expect(header).toContain('data-title-text')
})

it('marks the feature banner logo and gives it a text fallback', () => {
  expect(banner).toContain('data-title-logo')
  expect(banner).toContain('data-title-fallback')
})

it('marks the anime hero title variants and hides the Japanese subtitle in ja mode', () => {
  expect(hero).toContain('data-title-en')
  expect(hero).toContain('data-title-ja')
  expect(hero).toContain('data-title-ja-subtitle')
  expect(css).toMatch(
    /:root\[data-title-lang="ja"\]\s+\[data-title-ja-subtitle\]\s*\{[^}]*display:\s*none/
  )
})
