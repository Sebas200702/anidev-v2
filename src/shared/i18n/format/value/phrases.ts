/**
 * The closed words services put inside composed values, per language.
 *
 * @module shared/i18n/format/value/phrases
 */
import type { Locale } from '@shared/i18n/locales'

const PATTERNS = [
  /\(day TBA\)$/,
  /\(date TBA\)$/,
  /– present$/,
  / per ep$/,
  /^(\d+) episodes$/,
  /^(\d+) volumes$/,
]

const WORDS: Record<Exclude<Locale, 'en'>, string[]> = {
  'es-419': [
    '(día por confirmar)',
    '(fecha por confirmar)',
    '– hoy',
    ' por ep.',
    '$1 episodios',
    '$1 volúmenes',
  ],
  'pt-BR': [
    '(dia a confirmar)',
    '(data a confirmar)',
    '– atualmente',
    ' por ep.',
    '$1 episódios',
    '$1 volumes',
  ],
  fr: [
    '(jour à confirmer)',
    '(date à confirmer)',
    '– en cours',
    ' par ép.',
    '$1 épisodes',
    '$1 tomes',
  ],
  id: [
    '(hari belum ditentukan)',
    '(tanggal belum ditentukan)',
    '– sekarang',
    ' per ep.',
    '$1 episode',
    '$1 volume',
  ],
  de: [
    '(Tag noch offen)',
    '(Datum noch offen)',
    '– heute',
    ' pro Ep.',
    '$1 Episoden',
    '$1 Bände',
  ],
  it: [
    '(giorno da definire)',
    '(data da definire)',
    '– oggi',
    ' a ep.',
    '$1 episodi',
    '$1 volumi',
  ],
  ja: ['(曜日未定)', '(日付未定)', '– 現在', ' /話', '全$1話', '全$1巻'],
}

export const localizePhrases = (
  locale: Exclude<Locale, 'en'>,
  text: string
): string =>
  PATTERNS.reduce(
    (result, pattern, index) => result.replace(pattern, WORDS[locale][index]),
    text
  )
