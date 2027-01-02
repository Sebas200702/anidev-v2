/**
 * Reloads the current chapter from a chosen provider.
 *
 * @module domains/player/engines/manga/provider-switch
 */
import type {
  ChapterProviderInfo,
  ChapterRef,
  MangaPage,
  MangaSource,
} from '@player/manga-sources'
import { resolveLanguageSwitch } from './language'

export interface ChapterSwitchResult {
  ref: ChapterRef
  pages: MangaPage[]
  info: ChapterProviderInfo | undefined
}

export const resolveProviderSwitch = async (
  source: MangaSource,
  ref: ChapterRef,
  provider: string
): Promise<ChapterSwitchResult | null> => {
  const pages = await source.getPages(ref, undefined, provider)
  if (pages.length === 0) return null
  return { ref, pages, info: source.getChapterProviderInfo?.(ref) }
}

export const resolveLanguageWithProviders = async (
  source: MangaSource,
  ref: ChapterRef,
  language: string
): Promise<ChapterSwitchResult | null> => {
  const next = await resolveLanguageSwitch(source, ref, language)
  if (!next) return null
  return {
    ref: next.ref,
    pages: next.pages,
    info: source.getChapterProviderInfo?.(next.ref),
  }
}
