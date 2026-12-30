/**
 * Copy of the manga landing groups.
 *
 * @module domains/manga/components/manga-landing/constants
 */

/** Japanese word, line and cover arrangement of each reader group. */
export const READER_GROUPS: Record<
  string,
  { kanji: string; line: string; arrangement: 'fan' | 'row' | 'step' | 'lead' }
> = {
  Shounen: { kanji: '少年', line: 'Action and growth', arrangement: 'fan' },
  Seinen: { kanji: '青年', line: 'Darker themes', arrangement: 'row' },
  Shoujo: { kanji: '少女', line: 'Romance first', arrangement: 'step' },
  Josei: { kanji: '女性', line: 'Adult life', arrangement: 'lead' },
}

export const MANGA_FORMATS: Record<string, { label: string; line: string }> = {
  manga: { label: 'Manga', line: 'Japan, read right to left.' },
  manhwa: { label: 'Manhwa', line: 'Korea, long vertical scroll.' },
  manhua: { label: 'Manhua', line: 'China, often in colour.' },
  light_novel: { label: 'Light novel', line: 'Prose with illustrations.' },
  one_shot: { label: 'One-shot', line: 'One chapter, done.' },
  novel: { label: 'Novel', line: 'Prose.' },
}

/** Languages named before the `+N`. */
export const LANGUAGE_CHIPS = 4
