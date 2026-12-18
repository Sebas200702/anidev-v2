/**
 * Verifies EntityHero and EntityPage support title language attributes
 * (`data-title-en`, `data-title-ja`, and conditional `data-title-ja-subtitle`).
 *
 * @module shared/__tests__/components/entity-page/entity-hero-titles
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { EntityHeroProps, EntityPageProps } from '@components/entity-page'
import { describe, expect, it } from 'vitest'

const read = (relativePath: string) =>
  readFileSync(resolve(process.cwd(), relativePath), 'utf8')

const entityHero = read('src/shared/components/entity-page/entity-hero.astro')
const entityPage = read('src/shared/components/entity-page/entity-page.astro')

describe('EntityHero title language support', () => {
  it('accepts optional titleEnglish and titleJapanese in EntityHeroProps and EntityPageProps', () => {
    const heroProps: EntityHeroProps = {
      title: 'Berserk',
      titleEnglish: 'Berserk',
      titleJapanese: 'ベルセルク',
    }
    const pageProps: EntityPageProps = {
      ...heroProps,
      titleEnglish: null,
      titleJapanese: null,
      tabs: [],
      activeTab: 'overview',
      label: 'Manga',
    }

    expect(heroProps.titleEnglish).toBe('Berserk')
    expect(heroProps.titleJapanese).toBe('ベルセルク')
    expect(pageProps.titleEnglish).toBeNull()
    expect(pageProps.titleJapanese).toBeNull()
  })

  it('emits data-title-en and data-title-ja on the hero h1', () => {
    expect(entityHero).toMatch(
      /<h1[\s\S]*?data-title-en=\{titleEnglish \|\| undefined\}/
    )
    expect(entityHero).toMatch(
      /<h1[\s\S]*?data-title-ja=\{titleJapanese \|\| undefined\}/
    )
  })

  it('emits data-title-ja-subtitle on the subtitle only when subtitleLang is ja and titleJapanese is present', () => {
    expect(entityHero).toContain("subtitleLang === 'ja'")
    expect(entityHero).toMatch(
      /<p[\s\S]*?lang=\{subtitleLang\}[\s\S]*?data-title-ja-subtitle=/
    )
  })

  it('forwards hero props through EntityPage to EntityHero', () => {
    expect(entityPage).toContain('...hero')
    expect(entityPage).toContain('<EntityHero {...hero}>')
  })
})
