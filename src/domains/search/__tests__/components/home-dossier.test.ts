/**
 * Tests for the trending dossier helpers and zero-JS radio switcher markup.
 *
 * @module domains/search/__tests__/components/home-dossier
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { getDossierTopHref } from '@search/components/home-dossier/helpers'
import { describe, expect, it } from 'vitest'

describe('home dossier helpers', () => {
  it('links the "Top" action to the catalog sorted by its statistic', () => {
    expect(getDossierTopHref('anime')).toBe('/search/anime/sort-popularity')
    expect(getDossierTopHref('character')).toBe(
      '/search/characters/sort-favorites'
    )
  })
})

describe('HomeDossier switcher markup', () => {
  const source = readFileSync(
    resolve(
      process.cwd(),
      'src/domains/search/components/home-dossier/home-dossier.astro'
    ),
    'utf8'
  )
  const css = readFileSync(
    resolve(process.cwd(), 'src/styles/home-dossier.css'),
    'utf8'
  )

  it('switches panels with radio inputs and CSS :has()', () => {
    expect(source).toContain('type="radio"')
    expect(css).toContain(':has([data-dossier-radio=')
    expect(source).toContain('<label')
  })

  it('renders only the first panel and leaves the rest to the lazy partial', () => {
    expect(source).toContain('{index === 0 && <DossierPanel entry={entry} />}')
    expect(source).toMatch(/partials\/home\/dossier\/\$\{entry\.kind\}/)
    expect(source).toContain("import { initHomeDossier } from './script'")
  })

  it('hides the open entry from the slices and rings its panel on focus', () => {
    const home = readFileSync(
      resolve(
        process.cwd(),
        'src/domains/search/components/home-dossier/trend.css'
      ),
      'utf8'
    ).replace(/\s+/g, ' ')

    for (const index of [0, 7]) {
      expect(home).toContain(
        `[data-dossier-radio="${index}"]:checked) [data-dossier-tab="${index}"]`
      )
      expect(home).toContain(
        `[data-dossier-radio="${index}"]:focus-visible) [data-dossier-panel="${index}"]`
      )
    }
  })
})
