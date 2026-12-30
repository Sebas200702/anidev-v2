/**
 * Translates the facts of a search row when they are drawn. The rows keep the
 * English values, which code parses and compares.
 *
 * @module domains/search/utils/localize-row/util
 */
import type { Words } from './words'

const COUNTS: Record<string, string> = {
  TITLES: '{count} TITLES',
  MANGA: '{count} MANGA',
  SONGS: '{count} SONGS',
  ANIME: '{count} ANIME',
  roles: '{count} roles',
  credits: '{count} credits',
  songs: '{count} songs',
  EP: '{count} EP',
  CH: '{count} CH',
  VOL: '{count} VOL',
}
const COUNT = new RegExp(
  String.raw`^([\d,]+) (${Object.keys(COUNTS).join('|')})$`
)
const SEASON = /^(WINTER|SPRING|SUMMER|FALL) (\d{4})$/

/** A catalog value that was upper-cased stays upper-cased. */
const upperValue = (words: Words, part: string): string => {
  const label = words.value(part)
  return label === part ? part : label.toUpperCase()
}

const localizePart = (words: Words, part: string): string => {
  const count = COUNT.exec(part)
  if (count)
    return words.text(COUNTS[count[2]], { count: words.number(count[1]) })
  const season = SEASON.exec(part)
  if (season) return `${upperValue(words, season[1])} ${season[2]}`
  if (part.startsWith('EST. '))
    return words.text('EST. {date}', { date: part.slice(5) })
  if (part.startsWith('b. '))
    return words.text('b. {date}', { date: part.slice(3) })
  return part
}

/**
 * The ` · ` meta line. For anime and manga the first part is the format; the
 * other free parts (studio names) are never translated.
 */
export const localizeRowMeta = (
  words: Words,
  meta: string,
  type?: string
): string =>
  meta
    .split(' · ')
    .map((part, index) =>
      index === 0 && (type === 'anime' || type === 'manga')
        ? upperValue(words, part)
        : localizePart(words, part)
    )
    .join(' · ')

/** `VOICE ACTOR`, `STUDIO`, `MAIN` and the other row tags. */
export const localizeTag = (words: Words, tag: string): string =>
  words.text(tag)

/** `#5 RANKED`. */
export const localizeNote = (words: Words, note: string): string => {
  const rank = /^#(\d+) RANKED$/.exec(note)
  return rank ? words.text('#{rank} RANKED', { rank: rank[1] }) : note
}
