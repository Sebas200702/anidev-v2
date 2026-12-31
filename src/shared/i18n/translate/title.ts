/**
 * Entity page titles in the page language.
 *
 * @module shared/i18n/translate/title
 * @remarks
 * Titles are composed in English by the SEO builders (and reused by JSON-LD);
 * only the known kind or tab word at their end is translated, never the name.
 */
import { isTranslated, type Locale } from '@shared/i18n/locales'
import { TITLE_WORDS } from './title-words'

const BRAND = ' - AniDev'
const HOME = 'AniDev - Discover Anime, Manga & Anime Music'

const tabOf = (tabs: Record<string, string>, head: string) =>
  Object.keys(tabs)
    .filter((label) => head.endsWith(` ${label}`))
    .sort((a, b) => b.length - a.length)[0]

export const localizeTitle = (
  locale: Locale | undefined,
  title: string
): string => {
  if (!isTranslated(locale)) return title
  const words = TITLE_WORDS[locale]
  if (title === HOME) return words.home
  if (!title.endsWith(BRAND)) return title
  const head = title.slice(0, -BRAND.length)
  const dash = head.lastIndexOf(' - ')
  const kind = dash < 0 ? undefined : words.kinds[head.slice(dash + 3)]
  if (kind) return `${head.slice(0, dash)} - ${kind}${BRAND}`
  const tab = tabOf(words.tabs, head)
  return tab
    ? `${head.slice(0, -tab.length - 1)}: ${words.tabs[tab]}${BRAND}`
    : title
}

/** `Image for …`, the alt text mappers build (and cache) in English. */
export const localizeAlt = (
  locale: Locale | undefined,
  alt: string
): string => {
  if (!isTranslated(locale)) return alt
  const { imageOf, imageOfEpisode } = TITLE_WORDS[locale]
  return alt
    .replace(/^Image for Episode (\d+)/, `${imageOfEpisode}$1`)
    .replace(/^Image for /, imageOf)
}
