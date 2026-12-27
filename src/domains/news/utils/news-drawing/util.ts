/**
 * Pixel drawing and label of a story without artwork: by section, except a
 * death and an interview, which must not read as industry news.
 *
 * @module domains/news/utils/news-drawing/util
 */
import type { PixelSceneName } from '@components/pixel-scene/types'
import type { NewsEntityType, NewsStoryType } from '@news/types'
import { newsTabLabel, newsTabOf, type NewsTabId } from '@news/utils/news-tabs'

export interface NewsDrawing {
  scene: PixelSceneName
  label: string
}

const BY_TAB: Record<Exclude<NewsTabId, 'all'>, PixelSceneName> = {
  announcements: 'tickets',
  trailers: 'sofa',
  dates: 'wallcal',
  staff: 'passport',
  music: 'disks',
  manga: 'manga-landing',
  industry: 'booth',
}

const BY_TYPE: Partial<Record<NewsStoryType, NewsDrawing>> = {
  obituary: { scene: 'terms', label: 'In memory' },
  interview: { scene: 'faq', label: 'Interview' },
}

/** The drawing a type has of its own, whatever its section. */
export const ownDrawing = (type: NewsStoryType): NewsDrawing | undefined =>
  BY_TYPE[type]

export const newsDrawing = (
  type: NewsStoryType,
  entity?: NewsEntityType | null
): NewsDrawing => {
  const tab = newsTabOf(type, entity)
  return ownDrawing(type) ?? { scene: BY_TAB[tab], label: newsTabLabel(tab) }
}
