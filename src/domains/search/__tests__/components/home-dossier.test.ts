/**
 * Tests for the trending dossier helpers and zero-JS radio switcher markup.
 *
 * @module domains/search/__tests__/components/home-dossier
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  getDossierFieldIcon,
  getDossierTopHref,
} from '@search/components/home-dossier/helpers'
import { IconHash, IconStarFilled } from '@tabler/icons-react'
import { describe, expect, it } from 'vitest'

describe('home dossier helpers', () => {
  it('links the "Top" action to the catalog sorted by its statistic', () => {
    expect(getDossierTopHref('anime')).toBe('/search/anime/sort-popularity')
    expect(getDossierTopHref('character')).toBe(
      '/search/characters/sort-favorites'
    )
  })

  it('falls back to a hash glyph for unknown fields', () => {
    expect(getDossierFieldIcon('Score')).toBe(IconStarFilled)
    expect(getDossierFieldIcon('Whatever')).toBe(IconHash)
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
})
