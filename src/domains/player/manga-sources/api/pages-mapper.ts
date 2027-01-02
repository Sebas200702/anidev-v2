/**
 * Maps validated `/api/manga/:malId/chapters/:chapterId/pages` payloads.
 *
 * @module domains/player/manga-sources/api/pages-mapper
 */
import { readPrefs } from '@player/services/persistence'
import { isOnMobileData } from '@player/utils/connection'
import { sizePageUrl } from '@player/utils/manga-page-size'
import type { MangaPage } from '@player/manga-sources/types'
import type { MangaPagesState } from './validators'

export const mapMangaPages = (data: MangaPagesState): MangaPage[] => {
  if (
    data.format === 'text' &&
    Array.isArray(data.text) &&
    data.text.length > 0
  ) {
    return data.text.map((paragraph, index) => ({
      index,
      url: '',
      text: paragraph,
    }))
  }
  const { manga: size } = readPrefs().saving
  const isMobile = isOnMobileData()
  return [...data.pages]
    .toSorted((a, b) => a.index - b.index)
    .map((page) => ({ ...page, url: sizePageUrl(page.url, size, isMobile) }))
}
