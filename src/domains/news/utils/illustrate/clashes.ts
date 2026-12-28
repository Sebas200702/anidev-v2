/**
 * Whether a list of the entry would say something else than the news.
 *
 * @module domains/news/utils/illustrate/clashes
 */
import { fold, nameKey } from '@news/utils/story-input/clashes'
import type { CatalogSections, IllustratedStory, SectionName } from './types'

const FULL_DAY = /^\d{4}-\d{2}-\d{2}$/

/**
 * "Director: X" where the list gives that role to another. What a source calls
 * known counts too: the text may tell it.
 */
const otherName = (
  news: IllustratedStory,
  kind: 'cast' | 'staff',
  held: [string, string][]
) =>
  news.claims.some((claim) => {
    if (claim.kind !== kind) return false
    const [role, name] = claim.text.split(': ')
    const same = held.filter(([other]) => nameKey(other) === nameKey(role))
    return (
      !!name &&
      same.length > 0 &&
      !same.some(([, n]) => nameKey(n) === nameKey(name))
    )
  })

/** Every voice the catalog holds for the characters the list shows. */
const voicesOf = (
  cast: NonNullable<CatalogSections['cast']>,
  voices: string[]
): [string, string][] => {
  const shown = new Set(cast.map((c) => nameKey(c.character)))
  const held = voices.map((line) => line.split(': ') as [string, string])
  return [
    ...cast.map((c): [string, string] => [c.character, c.actor]),
    ...held.filter(([character]) => shown.has(nameKey(character))),
  ]
}

const CLASHES: Record<
  SectionName,
  (news: IllustratedStory, held: CatalogSections, voices: string[]) => boolean
> = {
  synopsis: () => false,
  cast: (news, { cast = [] }, voices) =>
    otherName(news, 'cast', voicesOf(cast, voices)),
  staff: (news, { staff = [] }) =>
    otherName(
      news,
      'staff',
      staff.map((c) => [c.role, c.name])
    ),
  songs: (news, { songs = [] }) =>
    news.claims.some((claim) => {
      if (claim.kind !== 'song' || claim.novelty === 'background') return false
      const { slot, song } = claim.song
      const taken = songs.filter((held) => slot && held.slot === slot)
      return taken.length > 0 && !taken.some((h) => fold(h.song) === fold(song))
    }),
  seasons: (news, { seasons = [] }) => {
    const next = seasons.at(-1)?.from
    return (
      !!next &&
      news.dates.some(
        ({ role, value }) =>
          (role === 'premiere' || role === 'broadcast') &&
          FULL_DAY.test(value) &&
          value !== next
      )
    )
  },
}

export const clashes = (
  section: SectionName,
  news: IllustratedStory,
  held: CatalogSections,
  voices: string[] = []
) => CLASHES[section](news, held, voices)
