/**
 * Typed dictionaries, English as the source.
 *
 * @module shared/i18n/messages/util
 * @remarks
 * A component keeps its dictionary in `messages.ts` beside it. A translation
 * missing a key does not type check. Dictionaries stay on the server: client
 * code gets its strings as props or `data-` attributes.
 */
import { DEFAULT_LOCALE, type Locale } from '@shared/i18n/locales'
import type { Messages, PluralMessage, Translation } from './types'

type Translated = Exclude<Locale, 'en'>

/**
 * Declares a dictionary.
 *
 * @param source - English text
 * @param translations - One complete translation per other language
 * @returns A lookup by language
 */
export const defineMessages = <T extends Messages>(
  source: T,
  translations: Record<Translated, Translation<T>>
) => {
  const all: Record<Locale, Translation<T>> = {
    ...translations,
    en: source as unknown as Translation<T>,
  }
  return Object.assign(
    (locale: Locale | undefined) => all[locale ?? DEFAULT_LOCALE],
    { all }
  )
}

/** `Light::theme` tells two meanings apart; English shows `Light`. */
export const stripSense = (english: string): string =>
  english.replace(/::[a-z]+$/, '')

/** Fills `{name}` placeholders; an unknown one stays visible. */
export const format = (
  message: string,
  values: Record<string, string | number>
): string =>
  message.replace(/\{(\w+)\}/g, (match, key) =>
    key in values ? String(values[key]) : match
  )

/**
 * Picks the plural form for a count and fills `{count}`.
 *
 * @param locale - Language of the message
 * @param message - Its forms
 * @param count - The number, printed with that language's separators
 */
export const plural = (
  locale: Locale,
  message: PluralMessage,
  count: number
): string => {
  const form = message[new Intl.PluralRules(locale).select(count)]
  return format(form ?? message.other, {
    count: new Intl.NumberFormat(locale).format(count),
  })
}

/**
 * Looks up text carried as its English label (nav items, tabs, entries).
 *
 * @returns The translation, or the label itself without one
 */
export const labelOf = (messages: object, label: string): string =>
  (messages as Record<string, string>)[label] ?? label
