/**
 * The `catalog` blocks of a draft: those that fit its news, then the cast, the
 * staff and the songs of the entry. Only with data, never of another season,
 * never a list that says otherwise. Code only, no model text. Pure.
 *
 * @module domains/news/utils/illustrate/util
 */
import type { NewsBlock } from '@news/types'
import type { CatalogContext, NewsEvent } from '@news/utils/story-input'
import { isSeasonOfNews } from '@news/utils/story-input/held'
import { clashes } from './clashes'
import { catalogSections, withoutDead } from './sections'
import type { IllustratedStory, SectionName } from './types'

const FITS: Partial<Record<NewsEvent, SectionName[]>> = {
  'new-season': ['synopsis', 'seasons'],
  'new-title': ['synopsis'],
  'new-anime': ['synopsis'],
  'new-manga': ['synopsis'],
  film: ['synopsis'],
  'new-episode': ['synopsis'],
  premiere: ['synopsis'],
  cast: ['cast'],
  staff: ['staff'],
  music: ['songs'],
}

/** Of whoever made the entry: an obituary shows none, nor does another season. */
const OF_ENTRY = new Set<SectionName>(['cast', 'staff', 'songs'])

const fitting = (
  news: IllustratedStory,
  context: CatalogContext
): SectionName[] => {
  const sequel: SectionName[] = news.relation === 'sequel' ? ['seasons'] : []
  const fits = news.events.flatMap((e) => FITS[e] ?? [])
  const isShown =
    !news.events.includes('death') && isSeasonOfNews(context, news)
  return [...new Set([...fits, ...sequel, ...OF_ENTRY])].filter(
    (name) => isShown || !OF_ENTRY.has(name)
  )
}

/** @returns The blocks to add after `body`, which keeps its indexes */
export const illustrate = (
  body: NewsBlock[],
  news: IllustratedStory,
  context: CatalogContext | null | undefined
): NewsBlock[] => {
  if (!context) return []
  const held = withoutDead(catalogSections(context), news.deceased)
  const has = new Set(
    body.flatMap((b) => (b.type === 'catalog' ? [b.section] : []))
  )
  return fitting(news, context)
    .filter(
      (name) => held[name] && !clashes(name, news, held, context.holds.cast)
    )
    .filter((name) => !has.has(name))
    .map((section) => ({ type: 'catalog', section }))
}
