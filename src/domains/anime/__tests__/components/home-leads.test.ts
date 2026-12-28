/**
 * The two lead pieces of the home: Spotlight and Recommended (S14).
 *
 * @module domains/anime/__tests__/components/home-leads
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (name: string) =>
  readFileSync(`src/domains/anime/components/${name}/${name}.astro`, 'utf8')
const spotlight = read('anime-spotlight')
const banner = read('anime-feature-banner')

describe('home lead pieces', () => {
  it.each([
    ['spotlight', spotlight],
    ['banner', banner],
  ])('%s keeps the heading, actions and title language marks', (_, source) => {
    expect(source).toContain('<SectionHeading')
    expect(source).toContain('<CarouselItemActions item={feature} />')
    expect(source).toContain('data-title-ja=')
    expect(source).not.toContain('PlateCaption')
  })

  it('frames the poster when the spotlight has no clear art', () => {
    expect(spotlight).toContain('feature.clearArt ?')
    expect(spotlight).toContain('spotlight-poster')
  })

  it('keeps the recommended title when logo or banner is missing', () => {
    expect(banner).toContain('feature.clearLogo ?')
    expect(banner).toContain('feature.bannerImage &&')
  })

  it('shows only the poster in the small image', () => {
    expect(banner).toMatch(
      /class="reco-poster"[^>]*>\s*<Picture[^>]*\/>\s*<\/a>/
    )
  })
})
