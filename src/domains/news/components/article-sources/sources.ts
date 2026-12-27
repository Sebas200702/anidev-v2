/**
 * Only web links are cited as links.
 *
 * @module domains/news/components/article-sources/sources
 */
import type { NewsSource } from '@news/types'

export const webSources = (
  sources: readonly NewsSource[]
): { name: string; url: string; host: string }[] =>
  sources.flatMap(({ name, url }) => {
    const parsed = URL.parse(url)
    if (parsed?.protocol !== 'https:' && parsed?.protocol !== 'http:') return []
    return [{ name, url, host: parsed.hostname.replace(/^www\./, '') }]
  })
