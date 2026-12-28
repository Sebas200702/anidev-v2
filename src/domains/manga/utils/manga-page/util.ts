/**
 * Loader and tabs of the manga page.
 *
 * @module domains/manga/utils/manga-page/util
 */
import { mangaPageService, type MangaPage } from '@manga/services/manga-page'
import type { EntityTabInput, LoadedEntity } from '@utils/entity-route'
import { MANGA_PAGE_TAB_LABELS } from './constants'
import type { MangaPageTab } from './types'

/**
 * Loads the page payload for the route.
 *
 * @param malId - MyAnimeList manga id
 * @returns The page with its canonical slug
 * @throws {DomainError} `MANGA_NOT_FOUND`
 * @throws {InfraError} When the main source fails (the route renders a 503)
 */
export const loadMangaPage = async (
  malId: number
): Promise<LoadedEntity<MangaPage>> => {
  const { value } = await mangaPageService.getMangaPage(malId)
  return { data: value, slug: value.full.slug }
}

/**
 * Tabs that have content, in nav order. Overview and Chapters are always
 * there, Reading order needs two titles: chapters hydrate silently from the providers, so an empty list is
 * a quiet hint, not a missing tab.
 *
 * @param page - The page payload
 * @returns `{ id, label, count }` per available tab
 */
export const getMangaTabs = ({
  characters,
  staff,
  relatedAnime,
  relatedWorks,
  media,
  readingOrder,
}: MangaPage): EntityTabInput[] => {
  const counts: Record<MangaPageTab, number | undefined> = {
    overview: undefined,
    'reading-order': undefined,
    chapters: undefined,
    media: media.length,
    characters: characters.length,
    staff: staff.length,
    related: relatedAnime.length + relatedWorks.length,
  }
  const isShown = (id: MangaPageTab) => {
    if (id === 'overview' || id === 'chapters') return true
    if (id === 'reading-order') return readingOrder.length >= 2
    return (counts[id] ?? 0) > 0
  }
  return (Object.keys(MANGA_PAGE_TAB_LABELS) as MangaPageTab[])
    .filter(isShown)
    .map((id) => ({ id, label: MANGA_PAGE_TAB_LABELS[id], count: counts[id] }))
}
