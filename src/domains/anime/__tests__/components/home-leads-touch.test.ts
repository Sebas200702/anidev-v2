/**
 * The lead titles of the home are 44px touch targets on phones (S14).
 *
 * @module domains/anime/__tests__/components/home-leads-touch
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const TARGET =
  "max-md:after:absolute max-md:after:inset-x-0 max-md:after:-inset-y-2.5 max-md:after:content-['']"

describe('lead title touch target', () => {
  it.each([
    'anime/components/anime-spotlight/anime-spotlight',
    'anime/components/anime-feature-banner/anime-feature-banner',
    'search/components/home-dossier/dossier-panel',
  ])('%s stretches its title link without moving it', (file) => {
    const source = readFileSync(`src/domains/${file}.astro`, 'utf8')

    expect(source).toContain(TARGET)
    // Positioned outside the h3, so its line clamp cannot cut the area.
    expect(source).toMatch(/<div class="relative[^"]*">\s*<h3/)
  })
})
