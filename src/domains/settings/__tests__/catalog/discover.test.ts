/**
 * @module domains/settings/__tests__/catalog/discover
 */
import { SETTINGS_CATEGORIES } from '@settings/catalog'
import { HOME_SECTION_KEYS } from '@utils/home-sections'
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
    'site.lists.loading',
    'site.lists.size',
    'site.search.sort',
  ])
})

it('names the meta part of a card by what it shows', () => {
  const show = find('cards-and-search')
    ?.blocks.flatMap((block) => block.settings)
    .find((row) => row.path === 'site.cards.show')
  const options = show?.control.kind === 'list' ? show.control.options : []

  expect(options.find(({ value }) => value === 'meta')?.label).toBe(
    'Format and season'
  )
})

it('has the title language on the Language page and nowhere else', () => {
  expect(paths('language')).toContain('site.language.titles')
  expect(paths('text-and-motion')).not.toContain('site.language.titles')
})

const discover = () =>
  SETTINGS_CATEGORIES.find(({ title }) => title === 'Discover')?.pages

it('lists the Discover pages as Home, Cards and search, Spoilers, Hidden titles', () => {
  expect(discover()?.map(({ title }) => title)).toEqual([
    'Home',
    'Cards and search',
    'Spoilers',
    'Hidden titles',
  ])
})

it('keeps the spoiler rows in the site group, covering nothing by default', () => {
  const rows = find('spoilers')?.blocks.flatMap((block) => block.settings)
  expect(rows?.map((row) => [row.path, row.fallback])).toEqual([
    ['site.spoilers.episodes', []],
    ['site.spoilers.cast', false],
  ])
  const episodes = rows?.[0]?.control
  expect(
    episodes?.kind === 'list' && episodes.options.map(({ value }) => value)
  ).toEqual(['thumb', 'title', 'synopsis'])
})

it('offers the formats of the catalog and no genres to hide', () => {
  expect(paths('hidden-titles')).toEqual(['site.hidden.formats'])
  const control = find('hidden-titles')?.blocks[0]?.settings[0]?.control
  expect(
    control?.kind === 'list' && control.options.map(({ value }) => value)
  ).toEqual(['TV', 'Movie', 'OVA', 'ONA', 'Special', 'Music'])
})

it('orders the home sections with the keys the home marks, all shown', () => {
  const row = find('home')?.blocks[0]?.settings[0]
  expect(row?.path).toBe('site.home.sections')
  expect(row?.control.kind).toBe('order')
  const keys =
    row?.control.kind === 'order'
      ? row.control.options.map(({ value }) => value)
      : []
  expect(keys).toEqual(HOME_SECTION_KEYS)
  expect(row?.fallback).toEqual(
    HOME_SECTION_KEYS.map((key) => ({ key, on: true }))
  )
})

it('lets the continue section be shown together, separately, by catalog or off', () => {
  const row = find('home')?.blocks[1]?.settings[0]
  expect(row?.path).toBe('site.home.continue')
  expect(row?.control.kind).toBe('select')
  const values =
    row?.control.kind === 'select'
      ? row.control.options.map(({ value }) => value)
      : []
  expect(values).toEqual(['together', 'separately', 'anime', 'manga', 'off'])
  expect(row?.fallback).toBe('together')
})

it('offers the view of every list, keeping each default until a choice', () => {
  const view = find('cards-and-search')
    ?.blocks.flatMap((block) => block.settings)
    .find((setting) => setting.path === 'site.search.view')
  expect(view?.label).toBe('Show lists as')
  expect(view?.hint).not.toMatch(/phone|search/i)
  expect(view?.fallback).toBe('default')
})
