/**
 * Dates of the news pages. The server writes absolute UTC dates, because the
 * HTML is cached; the browser adds the relative ones (`news-time`).
 *
 * @module domains/news/utils/news-dates/util
 */
import { intlTag, isTranslated, type Locale } from '@shared/i18n/locales'

const WEEKDAY_KANJI = ['日', '月', '火', '水', '木', '金', '土']

const format = (
  options: Intl.DateTimeFormatOptions,
  iso: string,
  locale?: Locale
) =>
  new Intl.DateTimeFormat(intlTag(locale), {
    timeZone: 'UTC',
    ...options,
  }).format(new Date(iso))

export const dayTitle = (day: string, locale?: Locale): string =>
  format({ weekday: 'short', month: 'short', day: 'numeric' }, day, locale)

export const dayKanji = (day: string): string =>
  `${WEEKDAY_KANJI[new Date(day).getUTCDay()]}曜`

export const weekdayName = (day: string, locale?: Locale): string =>
  format({ weekday: 'long' }, day, locale)

export const monthShort = (iso: string, locale?: Locale): string =>
  format({ month: 'short' }, iso, locale)

export const longDate = (iso: string, locale?: Locale): string =>
  format({ month: 'long', day: 'numeric', year: 'numeric' }, iso, locale)

export interface NewsDay<T> {
  day: string
  items: T[]
}

/** Items must come newest first. */
export const groupByDay = <T extends { publishedAt: string }>(
  items: readonly T[]
): NewsDay<T>[] => {
  const groups: NewsDay<T>[] = []
  for (const item of items) {
    const day = item.publishedAt.slice(0, 10)
    const last = groups.at(-1)
    if (last?.day === day) last.items.push(item)
    else groups.push({ day, items: [item] })
  }
  return groups
}

/** @returns Short and long "ago", or `null` when the date reads better */
export const agoParts = (
  iso: string,
  now: number,
  locale?: Locale
): [string, string] | null => {
  const minutes = Math.max(1, Math.floor((now - Date.parse(iso)) / 60_000))
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  if (days > 30) return null
  let [count, unit] = [minutes, 'minute']
  if (days) [count, unit] = [days, 'day']
  else if (hours) [count, unit] = [hours, 'hour']
  if (isTranslated(locale)) {
    const [short, one, many] = UNITS[locale][unit]
    const age = AGO[locale](`${count} ${count > 1 ? many : one}`)
    return [`${count}${short}`, age]
  }
  return [
    `${count}${unit.charAt(0)}`,
    `${count} ${unit}${count > 1 ? 's' : ''} ago`,
  ]
}

const UNITS: Record<
  Exclude<Locale, 'en'>,
  Record<string, [string, string, string]>
> = {
  'es-419': {
    minute: ['min', 'minuto', 'minutos'],
    hour: ['h', 'hora', 'horas'],
    day: ['d', 'día', 'días'],
  },
  'pt-BR': {
    minute: ['min', 'minuto', 'minutos'],
    hour: ['h', 'hora', 'horas'],
    day: ['d', 'dia', 'dias'],
  },
  fr: {
    minute: ['min', 'minute', 'minutes'],
    hour: ['h', 'heure', 'heures'],
    day: ['j', 'jour', 'jours'],
  },
  id: {
    minute: ['mnt', 'menit', 'menit'],
    hour: ['j', 'jam', 'jam'],
    day: ['hr', 'hari', 'hari'],
  },
  de: {
    minute: ['Min.', 'Minute', 'Minuten'],
    hour: ['Std.', 'Stunde', 'Stunden'],
    day: ['T.', 'Tag', 'Tagen'],
  },
  it: {
    minute: ['min', 'minuto', 'minuti'],
    hour: ['h', 'ora', 'ore'],
    day: ['g', 'giorno', 'giorni'],
  },
  ja: {
    minute: ['分', '分', '分'],
    hour: ['時間', '時間', '時間'],
    day: ['日', '日', '日'],
  },
}

const AGO: Record<Exclude<Locale, 'en'>, (span: string) => string> = {
  'es-419': (span) => `hace ${span}`,
  'pt-BR': (span) => `há ${span}`,
  fr: (span) => `il y a ${span}`,
  id: (span) => `${span} yang lalu`,
  de: (span) => `vor ${span}`,
  it: (span) => `${span} fa`,
  // No space between a number and its unit.
  ja: (span) => `${span.replace(' ', '')}前`,
}

const STORIES: Record<Locale, [string, string]> = {
  en: ['story', 'stories'],
  'es-419': ['noticia', 'noticias'],
  'pt-BR': ['notícia', 'notícias'],
  fr: ['actualité', 'actualités'],
  id: ['berita', 'berita'],
  de: ['Meldung', 'Meldungen'],
  it: ['notizia', 'notizie'],
  ja: ['件', '件'],
}

export const storyCount = (count: number, locale: Locale = 'en'): string =>
  `${count} ${STORIES[locale][count === 1 ? 0 : 1]}`
