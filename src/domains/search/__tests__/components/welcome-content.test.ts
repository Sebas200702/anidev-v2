/**
 * Tests for the pure parts of the landing and the links that lead to it.
 *
 * @module domains/search/__tests__/components/welcome-content
 */
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { FOOTER_COLUMNS } from '@components/footer/constants'
import { toCast } from '@search/components/welcome/cast'
import { toStoryRows } from '@search/components/welcome/story-rows'
import { welcomePoolFixture } from '@search/fixtures/welcome'
import { describe, expect, it } from 'vitest'

const [kimetsu, , dandadan] = welcomePoolFixture.works

describe('the three lines of a work', () => {
  it('counts what the catalog knows', () => {
    expect(toStoryRows(kimetsu).map(({ text }) => text)).toEqual([
      'Anime · 2019 · 26 episodes',
      'Manga · 23 volumes',
      'again · YUI',
    ])
  })

  it('dates a manga without a volume count and invents nothing', () => {
    expect(toStoryRows(dandadan)[1].text).toBe('Manga · since 2016')
    const bare = { ...dandadan, manga: { ...dandadan.manga, year: null } }
    expect(toStoryRows(bare)[1].text).toBe('Manga')
  })
})

describe('toCast', () => {
  it('has nothing to cast without works', () => {
    expect(toCast([])).toBeNull()
  })

  it('gives every cover once from a short pool', () => {
    const cast = toCast(welcomePoolFixture.works)
    const titles = cast?.readCovers.map(({ title }) => title)
    expect(new Set(titles).size).toBe(4)
    expect(cast?.languageCovers).toEqual([])
  })

  it('never repeats a manga two anime share', () => {
    const [first, second] = welcomePoolFixture.works
    const cast = toCast([first, { ...second, manga: first.manga }])
    expect(cast?.readCovers).toEqual([first.manga])
  })
})

describe('links to the landing', () => {
  const link = 'href="/welcome"'
  const read = (path: string) =>
    readFileSync(resolve(process.cwd(), 'src', path), 'utf8')

  it('is in the footer under its question', () => {
    expect(FOOTER_COLUMNS.flatMap(({ links }) => [...links])).toContainEqual({
      label: 'What is AniDev?',
      href: '/welcome',
    })
  })

  it.each([
    'pages/about.astro',
    'domains/auth/components/auth-screen/auth-screen.astro',
  ])('is offered by %s', (path) => {
    expect(read(path)).toContain(link)
    expect(read(path)).toContain('What is AniDev?')
  })
})
