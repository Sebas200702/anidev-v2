/**
 * What a person who died is known for: their works with covers, those the
 * news names first.
 *
 * @module domains/news/services/news-sections/works
 */
import { buildMediaUrl } from '@media/mappers/media-url'
import { titleKey } from '@news/utils/story-candidates'
import { personService } from '@people/services/person'
import { buildCatalogHref } from '@utils/entity-route'
import type { ArticleSection } from './types'

const SHOWN = 6

const read = async (id: number, medium: 'anime' | 'manga') => {
  const options = { medium, page: 1, limit: 100 }
  return (await personService.getCredits(id, options)).value.list
}

export const worksSection = async (
  id: number,
  knownFor: string[]
): Promise<ArticleSection> => {
  const all = (await Promise.all([read(id, 'manga'), read(id, 'anime')])).flat()
  const named = new Set(knownFor.map(titleKey))
  const rank = (w: (typeof all)[number]) =>
    [w.title, w.titleEnglish ?? ''].some((t) => named.has(titleKey(t))) ? 0 : 1
  const rows = all
    .toSorted((a, b) => rank(a) - rank(b) || (b.score ?? 0) - (a.score ?? 0))
    .slice(0, SHOWN)
    .map((work) => ({
      name: work.title,
      titleEnglish: work.titleEnglish,
      href: buildCatalogHref(work.medium, work.malId, work.title),
      image: buildMediaUrl({
        entity: work.medium,
        entity_id: work.malId,
        type: work.medium === 'manga' ? 'cover' : 'poster',
        size: 'small',
      }),
      thumb: 'portrait' as const,
      meta: [work.medium === 'manga' ? 'Manga' : 'Anime', work.year]
        .filter(Boolean)
        .join(' · '),
    }))
  return { rows }
}
