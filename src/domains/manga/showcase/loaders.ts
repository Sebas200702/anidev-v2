/**
 * Live loaders for the manga showcase entries.
 *
 * @module domains/manga/showcase/loaders
 */
import type { ShowcaseLoadOptions } from '@components/showcase'
import { mangaChaptersService } from '../services/manga-chapters'
import { mangaFullService } from '../services/manga-full'
import { mangaPageService } from '../services/manga-page'

const DEFAULT_MANGA_ID = 2

/** Real manga DTO, honoring `?id=`. */
export const loadMangaHero = async ({ recordId }: ShowcaseLoadOptions) => {
  const { value } = await mangaFullService.getMangaFullByMalId(
    recordId ?? DEFAULT_MANGA_ID
  )
  return { details: value, readHref: `/manga/${value.malId}/chapter/1` }
}

/** Stored chapters of a real manga; read-only, never triggers a refresh. */
export const loadMangaChapterList = async ({
  recordId,
}: ShowcaseLoadOptions) => {
  const malId = recordId ?? DEFAULT_MANGA_ID
  const state = await mangaChaptersService.list(malId)
  return { malId, state, language: state.chapters[0]?.language }
}

/** Volume covers and banner of a real manga, honoring `?id=`. */
export const loadMangaGallery = async ({ recordId }: ShowcaseLoadOptions) => {
  const { value } = await mangaPageService.getMangaPage(
    recordId ?? DEFAULT_MANGA_ID
  )
  const { malId, title } = value.full
  return { malId, title, gallery: value.gallery }
}
