/**
 * @module domains/settings/__tests__/catalog/discover
 */
import { SETTINGS_CATEGORIES } from '@settings/catalog'
import { expect, it } from 'vitest'

const find = (slug: string) =>
  SETTINGS_CATEGORIES.flatMap(({ pages }) => pages).find(
    (page) => page.slug === slug
  )
const paths = (slug: string) =>
  find(slug)?.blocks.flatMap((block) => block.settings.map((s) => s.path))

it('puts Discover right after Language', () => {
  const titles = SETTINGS_CATEGORIES.map(({ title }) => title)
  expect(titles.indexOf('Discover')).toBe(titles.indexOf('Language') + 1)
})

it('keeps the card and search rows in the site group', () => {
  expect(paths('cards-and-search')).toEqual([
    'site.cards.size',
    'site.cards.show',
    'site.search.view',
    'site.search.sort',
  ])
})

it('has the title language on the Language page and nowhere else', () => {
  expect(paths('language')).toContain('site.language.titles')
  expect(paths('text-and-motion')).not.toContain('site.language.titles')
})
