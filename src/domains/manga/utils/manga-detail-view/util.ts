/**
 * Maps the manga detail payload to what the shared detail components render.
 *
 * @module domains/manga/utils/manga-detail-view/util
 * @remarks
 * Cast and staff reuse the anime section components, the aside its
 * information and genre panels, and related works the book cards of the
 * catalog. Every name and chip carries its link: manga to their page, the
 * rest to the catalog view that lists them (see `@search/utils/entity-href`).
 */
import type { AnimeCharacter, AnimeStaff } from '@anime/types'
import type { InfoLink, InfoRow } from '@anime/components/anime-info-aside'
import type { MangaFullDetails } from '@manga/types'
import { MANGA_MAGAZINE_ROLE } from '@manga/constants'
import { buildMediaUrl } from '@media/mappers/media-url'
import {
  buildDemographicHref,
  buildGenreHref,
  buildMagazineHref,
} from '@search/utils/entity-href'
import { buildSearchPath } from '@search/utils/search-url'
import type { SearchResultRow } from '@search/mappers/search-result-row'
import { buildMangaIdHref } from '../manga-chapter-href'

/** Cast in the shape of the anime cast cards, each voice with its language. */
export const toCastCharacters = (
  characters: MangaFullDetails['characters']
): AnimeCharacter[] =>
  characters.map((character) => ({
    malId: character.characterId,
    url: null,
    name: character.name,
    role: character.role,
    imageUrl: character.imageUrl,
    about: null,
    voiceActors: character.voiceActors.map((actor) => ({
      language: actor.language,
      person: {
        malId: actor.staffId,
        url: `https://myanimelist.net/people/${actor.staffId}`,
        name: actor.name,
        imageUrl: actor.imageUrl,
      },
    })),
  }))

/** Staff credits grouped by person, in the shape of the anime staff list. */
export const toStaffCredits = (
  staff: MangaFullDetails['staff']
): AnimeStaff[] => {
  const credits = new Map<number, AnimeStaff>()
  for (const { staffId, name, role, imageUrl } of staff) {
    const entry = credits.get(staffId) ?? {
      person: {
        malId: staffId,
        url: `https://myanimelist.net/people/${staffId}`,
        name,
        imageUrl,
      },
      positions: [],
    }
    if (role && !entry.positions.includes(role)) entry.positions.push(role)
    credits.set(staffId, entry)
  }
  return [...credits.values()]
}

/** Serialization magazines of the work, linked to their manga catalog view. */
export const getMagazineLinks = (
  publishers: MangaFullDetails['publishers']
): InfoLink[] =>
  publishers
    .filter(({ role, name }) => role === MANGA_MAGAZINE_ROLE && name)
    .map(({ producerId, name }) => ({
      name,
      href: buildMagazineHref(producerId),
    }))

/** Information rows in display order; unknown values are left out. */
export const buildMangaInfoRows = (manga: MangaFullDetails): InfoRow[] => {
  const magazines = getMagazineLinks(manga.publishers)
  const rows: InfoRow[] = [
    { label: 'Type', value: manga.type },
    { label: 'Status', value: manga.status },
    { label: 'Volumes', value: manga.volumes ? String(manga.volumes) : '' },
    { label: 'Chapters', value: manga.chapters ? String(manga.chapters) : '' },
    {
      label: 'Serialization',
      value: magazines.length
        ? magazines.map(({ name }) => name).join(', ')
        : (manga.serialization ?? ''),
      links: magazines.length ? magazines : undefined,
    },
    { label: 'Published', value: manga.publishedFrom?.slice(0, 10) ?? '' },
  ]
  return rows.filter(({ value }) => value !== '')
}

/**
 * Genres, themes and demographics as links, each once.
 *
 * @remarks
 * The catalog has no theme filter, so a theme opens the manga search of its
 * name.
 */
export const getMangaTagLinks = ({
  genres,
  themes,
  demographics,
}: Pick<
  MangaFullDetails,
  'genres' | 'themes' | 'demographics'
>): InfoLink[] => {
  const tags = new Map<string, InfoLink>()
  const add = (name: string, href: string) => {
    if (!tags.has(name)) tags.set(name, { name, href })
  }
  for (const { name } of genres) add(name, buildGenreHref('manga', name))
  for (const { name } of themes) {
    add(
      name,
      buildSearchPath({
        type: 'manga',
        q: name,
        genre: [],
        status: [],
        format: [],
        page: 1,
      })
    )
  }
  for (const { name } of demographics) add(name, buildDemographicHref(name))
  return [...tags.values()]
}

/** Related works as book-card rows linked to their manga page. */
export const toRelatedRows = (
  relations: MangaFullDetails['relations']
): SearchResultRow[] => {
  const seen = new Set<number>()
  return relations.flatMap(({ relation, entry }) =>
    entry.flatMap(({ mangaId, title }) => {
      if (seen.has(mangaId)) return []
      seen.add(mangaId)
      return [
        {
          key: `manga-${mangaId}`,
          id: `manga-${mangaId}`,
          type: 'manga' as const,
          title,
          meta: relation.toUpperCase(),
          imageUrl: buildMediaUrl({
            entity: 'manga',
            entity_id: mangaId,
            type: 'cover',
            size: 'small',
          }),
          thumb: 'book' as const,
          isRound: false,
          href: buildMangaIdHref(mangaId),
        },
      ]
    })
  )
}
