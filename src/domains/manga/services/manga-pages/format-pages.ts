/**
 * Formats upstream manga pages into public API payloads.
 *
 * @module domains/manga/services/manga-pages/format-pages
 */
import {
  MANGA_IMAGE_PROXY_PATH,
  mintMangaImageToken,
} from '@manga/services/manga-image-token'
import type { MangaPagesState } from './types'

/** Upstream pages of one chapter, before any URL is signed. */
export interface ResolvedMangaPages {
  chapter: NonNullable<MangaPagesState['chapter']>
  provider: string | null
  providers?: string[]
  format?: 'images' | 'text'
  urls: string[]
  text?: string[]
  headers: Record<string, string>
}

export const formatMangaPagesState = (
  resolved: ResolvedMangaPages
): MangaPagesState => {
  const { chapter, provider, providers, format, urls, text, headers } = resolved
  const withProviders = providers && providers.length > 0 ? { providers } : {}
  if (format === 'text' && text && text.length > 0) {
    return {
      chapter,
      provider,
      ...withProviders,
      format: 'text',
      pages: [],
      text,
    }
  }
  return {
    chapter,
    provider,
    ...withProviders,
    pages: urls.map((url, index) => ({
      index,
      url: `${MANGA_IMAGE_PROXY_PATH}${mintMangaImageToken({ url, headers })}`,
    })),
  }
}
