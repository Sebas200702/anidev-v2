/**
 * Server-side translation of interface text, keyed by the English text.
 *
 * @module shared/i18n/translate/util
 * @remarks
 * Templates read `t('Watch Now')`: English stays in the source and a missing
 * entry shows English. A test fails when a text used with `t` has no Spanish.
 * Browser scripts use `@shared/i18n/translate/client`.
 */
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import type { Locale } from '@shared/i18n/locales'
import { format, stripSense } from '@shared/i18n/messages'
import { CLIENT_TEXTS, spanishTexts } from './es'

export type Values = Record<string, string | number>

export const translator =
  (locale: Locale | undefined) =>
  (english: string, values: Values = {}): string =>
    format(
      (locale === 'es-419' && spanishTexts[english]) || stripSense(english),
      values
    )

/** The entries browser scripts need, for the page to embed. */
export const clientDictionary = (
  locale: Locale | undefined
): Record<string, string> =>
  locale === 'es-419'
    ? Object.fromEntries(
        CLIENT_TEXTS.map((english) => [english, spanishTexts[english]])
      )
    : {}

const SHELF =
  /^Popular (?:(.+) )?(anime openings|anime endings|anime themes|anime|manga)$/
const SHELF_NOUNS: Record<string, [string, string]> = {
  anime: ['Anime', 'popular'],
  manga: ['Manga', 'popular'],
  'anime themes': ['Temas de anime', 'populares'],
  'anime openings': ['Openings de anime', 'populares'],
  'anime endings': ['Endings de anime', 'populares'],
}

/** `Popular Action anime`, built by the home shelves. */
export const localizeShelfTitle = (
  locale: Locale | undefined,
  title: string
): string => {
  const match = locale === 'es-419' ? SHELF.exec(title) : null
  if (!match) return translator(locale)(title)
  const [noun, adjective] = SHELF_NOUNS[match[2]]
  const genre = match[1]
  const heading = `${noun} ${adjective}`
  return genre
    ? `${heading}: ${catalogLabel(catalogDictionary(locale), genre)}`
    : heading
}
