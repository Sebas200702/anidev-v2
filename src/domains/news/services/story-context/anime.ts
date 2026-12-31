/**
 * @module domains/news/services/story-context/anime
 */
import { animeCharacterService } from '@anime/services/anime-characters'
import { animeFullService } from '@anime/services/anime-full'
import { animeSourceMangaService } from '@anime/services/anime-source-manga'
import { animeStaffService } from '@anime/services/anime-staff'
import { animeWatchOrderService } from '@anime/services/anime-watch-order'
import type { AnimeCharacter, AnimeFullDetails } from '@anime/types'
import { studioNames } from '@news/services/studio-names'
import type { CatalogContext } from '@news/utils/story-input'
import { type Voices, voiceOf } from '@news/utils/voices'
import { orNone } from './or-none'

const STAFF_ROLES = [
  'Original Creator',
  'Director',
  'Series Composition',
  'Character Design',
]
const UPCOMING = 'Not yet aired'
const MAX_EARLIER = 3
const MAX_PER_ROLE = 3

/** MAL stores a bare year as January 1: that is no full date. */
const fullDay = (value: string | null) => {
  const day = value?.slice(0, 10) ?? null
  return day && !day.endsWith('-01-01') ? day : null
}

const full = async (id: number) =>
  (await animeFullService.getAnimeFullByMalId(id)).value

const seasonOf = (anime: AnimeFullDetails) => ({
  title: anime.title,
  from: fullDay(anime.airedFrom),
  episodes: anime.episodes || null,
})

/** A line backs sentences about people: none unless the voice is certain. */
const castOf = (characters: AnimeCharacter[], isNamed: Voices) =>
  characters
    .filter((c) => c.role === 'Main')
    .slice(0, 4)
    .flatMap(({ name, voiceActors }) => {
      if (!name) return []
      const { actor } = voiceOf(name, voiceActors, isNamed)
      return actor ? [{ character: name, actor: actor.person.name }] : []
    })

const STATUS: Record<string, CatalogContext['holds']['status']> = {
  [UPCOMING]: 'upcoming',
  'Currently Airing': 'airing',
}

/** Our own credits of this entry, against which the news is read. */
const holdingsOf = (
  anime: AnimeFullDetails,
  characters: AnimeCharacter[]
): CatalogContext['holds'] => ({
  status: STATUS[anime.status] ?? 'finished',
  titles: [anime.title, ...anime.titles.map(({ title }) => title)],
  cast: characters.flatMap(({ name, voiceActors }) =>
    (voiceActors ?? []).map(({ person }) => `${name}: ${person.name}`)
  ),
  songs: (['openings', 'endings'] as const).flatMap((list) =>
    anime.music[list].map(({ title, artists }) => ({
      song: title,
      artist: artists.map(({ name }) => name).join(', '),
      slot: list === 'openings' ? ('opening' as const) : ('ending' as const),
    }))
  ),
  trailerId: anime.trailerYoutubeId ?? null,
})

export const animeContext = async (
  id: number,
  isNamed: Voices
): Promise<CatalogContext> => {
  const anime = await full(id)
  const chain = await orNone(animeWatchOrderService.getWatchOrder(id), [])
  const at = chain.findIndex((entry) => entry.malId === id)
  const earlier = chain
    .slice(0, Math.max(0, at))
    .filter((entry) => entry.status !== UPCOMING)
    .slice(-(MAX_EARLIER - 1))
  const read = await Promise.all(
    earlier.map((entry) => orNone(full(entry.malId), null))
  )
  const nextId = chain
    .slice(at + 1)
    .find((entry) => entry.status === UPCOMING)?.malId
  const next = nextId ? await orNone(full(nextId), null) : null
  const upcoming = anime.status === UPCOMING ? anime : next
  const [staff, characters, manga] = await Promise.all([
    orNone(animeStaffService.getAnimeStaff(id, { animeKnown: true }), null),
    orNone(
      animeCharacterService.getAnimeCharacters(id, { animeKnown: true }),
      null
    ),
    orNone(animeSourceMangaService.findSourceManga(id), null),
  ])
  const credits = (staff?.value ?? []).flatMap(({ person, positions }) =>
    positions
      .filter((role) => STAFF_ROLES.includes(role))
      .map((role) => ({ role, name: person.name }))
  )
  const known = (value: string | null) =>
    value && value !== 'Unknown' ? value : null
  return {
    name: anime.title,
    synopsis: anime.synopsis,
    format: known(anime.type),
    studios: await studioNames(anime.producers),
    source: known(anime.source),
    sourceTitle: manga?.title ?? null,
    genres: anime.genres.map((g) => g.name),
    themes: anime.themes.map((g) => g.name),
    demographics: anime.demographics.map((g) => g.name),
    previous: [...read, anime.status in STATUS ? null : anime].flatMap(
      (entry) => (entry ? [seasonOf(entry)] : [])
    ),
    announced: upcoming ? seasonOf(upcoming) : null,
    cast: castOf(characters?.value ?? [], isNamed),
    holds: holdingsOf(anime, characters?.value ?? []),
    // Every holder of a role: naming only the first would deny the others.
    staff: STAFF_ROLES.flatMap((role) =>
      credits.filter((c) => c.role === role).slice(0, MAX_PER_ROLE)
    ),
  }
}
