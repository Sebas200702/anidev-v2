/**
 * Fills what our own person data is missing with TMDB's, for the page only.
 *
 * @module domains/people/utils/tmdb-fill/util
 */
import type { PersonProfile, TmdbPerson } from '@people/types'
import { parseAbout } from '@people/utils/about-facts'
import { toIdLinks } from '@people/utils/external-id-links'
import { type EntityLink, toExternalLinks } from '@people/utils/external-links'
import { formatPartialDate } from '@people/utils/partial-date'
import { isKnownValue } from '@people/utils/profile-facts'

const BIRTHPLACE_LABELS = new Set(['birthplace', 'birth place', 'hometown'])

const known = (value: string | null | undefined) =>
  isKnownValue(value) ? (value ?? '').trim() : null

/** The stored date, else TMDB's when it is one. */
const date = (own: string | null, other: string | null) =>
  formatPartialDate(own) || !formatPartialDate(other) ? own : other

/** Our links, then TMDB's homepage and ids for what we do not link yet. */
export const fillLinks = (
  links: EntityLink[],
  { homepage, imdbId, tmdbId }: TmdbPerson
): EntityLink[] => {
  const labels = new Set(links.map(({ label }) => label))
  const extra = toExternalLinks([
    { site: 'Official website', url: homepage ?? '' },
    ...toIdLinks(
      [
        { source: 'imdb', value: imdbId ?? '' },
        { source: 'tmdb', value: tmdbId ? String(tmdbId) : '' },
      ],
      'staff'
    ),
  ]).filter(({ label }) => !labels.has(label))
  return extra.length > 0 ? [...links, ...extra] : links
}

/** The profile to draw and whether anything on it comes from TMDB. */
export const fillPersonProfile = (
  profile: PersonProfile,
  tmdb: TmdbPerson | null,
  { hasNames = false }: { hasNames?: boolean } = {}
): { profile: PersonProfile; isTmdbSourced: boolean } => {
  if (!tmdb) return { profile, isTmdbSourced: false }
  const { facts: stated, prose } = parseAbout(profile.about)
  const isPlaceStated = stated.some(({ label }) =>
    BIRTHPLACE_LABELS.has(label.toLowerCase())
  )
  const biography = prose === '' ? known(tmdb.biography) : null
  const aliases = hasNames || profile.facts.alias ? [] : (tmdb.aliases ?? [])
  const filled: PersonProfile = {
    ...profile,
    birthday: date(profile.birthday, tmdb.birthday),
    deathDate: date(profile.deathDate, tmdb.deathday),
    birthplace:
      profile.birthplace || isPlaceStated
        ? profile.birthplace
        : known(tmdb.birthplace),
    about: biography
      ? [profile.about, biography].filter(Boolean).join('\n\n')
      : profile.about,
    facts:
      aliases.length > 0 ? { ...profile.facts, alias: aliases } : profile.facts,
    links: fillLinks(profile.links, tmdb),
  }
  const isTmdbSourced = (Object.keys(filled) as (keyof PersonProfile)[]).some(
    (key) => filled[key] !== profile[key]
  )
  return { profile: isTmdbSourced ? filled : profile, isTmdbSourced }
}
