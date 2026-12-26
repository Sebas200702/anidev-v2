/**
 * Link of the chapter list in one language and order.
 *
 * @module domains/manga/components/manga-chapter-list/list-href
 */
import type { ChapterOrder } from '@manga/utils/manga-chapter-volumes'

/** `?lang=es&order=oldest#chapters`; newest-first is the default order. */
export const buildListHref = (
  basePath: string,
  language: string,
  order: ChapterOrder
): string => {
  const query = new URLSearchParams()
  if (language) query.set('lang', language)
  if (order === 'oldest') query.set('order', order)
  const search = query.size > 0 ? `?${query}` : ''
  return `${basePath}${search}#chapters`
}
