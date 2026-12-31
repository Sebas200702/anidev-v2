import { pageLocale } from '@shared/i18n/client'
import { localizeHref } from '@shared/i18n/path'

/**
 * Panel HTML of the anime detail tabs, cached per partial URL.
 *
 * @module domains/anime/components/anime-section-nav/panel-cache
 */
const panelCache = new Map<string, string>()

/** Remembers a panel already in the DOM. */
export const cachePanel = (href: string, html: string): void => {
  panelCache.set(href, html)
}

/** Cached or fetched panel HTML; `undefined` when the partial failed. */
export const fetchPanel = async (href: string): Promise<string | undefined> => {
  const cached = panelCache.get(href)
  if (cached !== undefined) return cached
  try {
    // Partials are pages: without the prefix they answer in English.
    const response = await fetch(localizeHref(href, pageLocale()), {
      headers: { accept: 'text/html' },
    })
    if (!response.ok) return undefined
    const html = await response.text()
    cachePanel(href, html)
    return html
  } catch {
    return undefined
  }
}
