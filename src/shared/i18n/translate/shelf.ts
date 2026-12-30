/**
 * The headings the home shelves build in English.
 *
 * @module shared/i18n/translate/shelf
 */
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import { isTranslated, type Locale } from '@shared/i18n/locales'
import { translator } from './util'

const SHELF =
  /^Popular (?:(.+) )?(anime openings|anime endings|anime themes|anime|manga)$/

const HEADINGS: Record<Exclude<Locale, 'en'>, Record<string, string>> = {
  'es-419': {
    anime: 'Anime popular',
    manga: 'Manga popular',
    'anime themes': 'Temas de anime populares',
    'anime openings': 'Openings de anime populares',
    'anime endings': 'Endings de anime populares',
  },
  'pt-BR': {
    anime: 'Animes populares',
    manga: 'Mangás populares',
    'anime themes': 'Temas de anime populares',
    'anime openings': 'Aberturas de anime populares',
    'anime endings': 'Encerramentos de anime populares',
  },
  fr: {
    anime: 'Anime populaires',
    manga: 'Mangas populaires',
    'anime themes': 'Génériques d’anime populaires',
    'anime openings': 'Openings d’anime populaires',
    'anime endings': 'Endings d’anime populaires',
  },
  id: {
    anime: 'Anime populer',
    manga: 'Manga populer',
    'anime themes': 'Lagu tema anime populer',
    'anime openings': 'Lagu pembuka anime populer',
    'anime endings': 'Lagu penutup anime populer',
  },
  de: {
    anime: 'Beliebte Anime',
    manga: 'Beliebte Manga',
    'anime themes': 'Beliebte Anime-Titelsongs',
    'anime openings': 'Beliebte Anime-Openings',
    'anime endings': 'Beliebte Anime-Endings',
  },
  it: {
    anime: 'Anime popolari',
    manga: 'Manga popolari',
    'anime themes': 'Sigle di anime popolari',
    'anime openings': 'Opening di anime popolari',
    'anime endings': 'Ending di anime popolari',
  },
  ja: {
    anime: '人気のアニメ',
    manga: '人気のマンガ',
    'anime themes': '人気のアニメ主題歌',
    'anime openings': '人気のアニメOP',
    'anime endings': '人気のアニメED',
  },
}

/** `Popular Action anime`, built by the home shelves. */
export const localizeShelfTitle = (
  locale: Locale | undefined,
  title: string
): string => {
  const match = isTranslated(locale) ? SHELF.exec(title) : null
  if (!match || !isTranslated(locale)) return translator(locale)(title)
  const heading = HEADINGS[locale][match[2]]
  const genre = match[1]
  return genre
    ? `${heading}: ${catalogLabel(catalogDictionary(locale), genre)}`
    : heading
}
