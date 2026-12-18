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
import type { InfoLink } from '@anime/components/anime-info-aside'
import type { MangaFullDetails } from '@manga/types'
import { buildMediaUrl } from '@media/mappers/media-url'
import {
  buildDemographicHref,
  buildGenreHref,
  buildThemeHref,
} from '@search/utils/entity-href'
import type { SearchResultRow } from '@search/mappers/search-result-row'
import { buildCatalogHref } from '@utils/entity-route'
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'

/** Cast in the shape of the anime cast cards, each voice with its language. */
export const toCastCharacters = (
  characters: MangaFullDetails['characters']
): AnimeCharacter[] =>
  characters.map((character) => ({
    malId: character.characterId,
    url: buildCharacterHref({
      malId: character.characterId,
      name: character.name,
    }),
    name: character.name,
    role: character.role,
    imageUrl: character.imageUrl,
    about: null,
    voiceActors: character.voiceActors.map((actor) => ({
      language: actor.language,
      person: {
        malId: actor.staffId,
        url: buildPersonHref({ malId: actor.staffId, name: actor.name }),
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
        url: buildPersonHref({ malId: staffId, name }),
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

/**
 * Genres, themes and demographics as links, each once.
 *
 * @remarks Themes open the name search: the catalog has no theme filter.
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
    add(name, buildThemeHref('manga', name))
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
          href: buildCatalogHref('manga', mangaId, title),
        },
      ]
    })
  )
}
