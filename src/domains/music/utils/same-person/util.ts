/**
 * Whether a music artist and the staff row its `mal_id` points to are the
 * same person.
 *
 * @module domains/music/utils/same-person/util
 * @remarks
 * Group credits (`X feat. Y`) and character credits (`X (CV: Y)`) carry the id
 * of someone else, so the names must agree before the staff data is shown.
 */
import { byCodeUnit } from '@utils/code-unit-order'

/** Names of a staff row. */
export interface PersonNames {
  name: string
  givenName: string | null
  familyName: string | null
  aliases: string[]
}

/** A trailing gloss with no Latin letter: the name in its native script. */
const NATIVE_GLOSS = /\s*[（(][^()（）\p{Script=Latin}]*[）)]$/u

/** The words of a name: accents, case and romaji long vowels ignored. */
const words = (value: string): string[] =>
  value
    .replace(NATIVE_GLOSS, '')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .split(/[^\p{L}\p{N}]+/u)
    .map((word) =>
      word.replace(/o[ou]|oh(?![aeiouy])/g, 'o').replace(/uu/g, 'u')
    )
    .filter(Boolean)

/** Two names match in any word order, or ignoring where the words break. */
const isSameName = (first: string[], second: string[]): boolean =>
  first.join('') === second.join('') ||
  [...first].sort(byCodeUnit).join(' ') ===
    [...second].sort(byCodeUnit).join(' ')

/**
 * @param artistName - Credited artist name
 * @param person - Names of the linked staff row
 * @returns `true` when one of the staff names or aliases is the artist name
 */
export const isSamePerson = (
  artistName: string,
  { name, givenName, familyName, aliases }: PersonNames
): boolean => {
  const wanted = words(artistName)
  const candidates = [
    name,
    `${givenName ?? ''} ${familyName ?? ''}`,
    ...aliases.flatMap((alias) => [alias, ...alias.split(', ')]),
  ]
  return (
    wanted.length > 0 &&
    candidates.some((each) => isSameName(words(each), wanted))
  )
}

/**
 * The staff id whose portrait the artist may show.
 *
 * @returns `malId`, or `null` without a staff row or with another name
 */
export const toStaffPortraitId = (
  artistName: string,
  malId: number | null,
  person: PersonNames | null
): number | null =>
  malId !== null && person && isSamePerson(artistName, person) ? malId : null
