/**
 * Verifies MangaPage and MangaHero wire title language attributes
 * (`data-title-en`, `data-title-ja`, `data-title-ja-subtitle`).
 *
 * @module domains/manga/__tests__/components/manga-title-language
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (relativePath: string) =>
  readFileSync(resolve(process.cwd(), relativePath), 'utf8')

const mangaPage = read(
  'src/domains/manga/components/manga-page/manga-page.astro'
)
const mangaHero = read(
  'src/domains/manga/components/manga-hero/manga-hero.astro'
)

describe('Manga detail title language attributes', () => {
  it('passes titleEnglish and titleJapanese from MangaPage to EntityPage', () => {
    expect(mangaPage).toContain('titleEnglish={full.titleEnglish}')
    expect(mangaPage).toContain('titleJapanese={full.titleJapanese}')
  })

  it('emits data-title-en and data-title-ja on MangaHero h1', () => {
    expect(mangaHero).toMatch(
      /<h1[\s\S]*?data-title-en=\{details\.titleEnglish \|\| undefined\}/
    )
    expect(mangaHero).toMatch(
      /<h1[\s\S]*?data-title-ja=\{details\.titleJapanese \|\| undefined\}/
    )
  })

  it('marks the Japanese subtitle in MangaHero with data-title-ja-subtitle', () => {
    expect(mangaHero).toMatch(
      /<p[\s\S]*?lang="ja"[\s\S]*?data-title-ja-subtitle/
    )
  })
})
