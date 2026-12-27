/**
 * @module domains/news/components/article-card/labels
 */
import type { NewsEntityType } from '@news/types'

export const VIEW_LABELS: Record<NewsEntityType, string> = {
  anime: 'View anime',
  manga: 'View manga',
  music: 'View song',
  character: 'View character',
  staff: 'View profile',
  producer: 'View studio',
  magazine: 'View magazine',
}
