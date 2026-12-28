/**
 * The lists of an anime, as rows that link to the pages of each entity.
 * Every read applies the parental floor.
 *
 * @module domains/news/services/news-sections/anime
 */
import { animeCharacterService } from '@anime/services/anime-characters'
import { animeFullService } from '@anime/services/anime-full'
import { animeMusicService } from '@anime/services/anime-music'
import { animeStaffService } from '@anime/services/anime-staff'
import { animeWatchOrderService } from '@anime/services/anime-watch-order'
import { synopsisOf } from '@news/utils/illustrate'
import { type Voices, voiceOf } from '@news/utils/voices'
import { buildCharacterHref, buildPersonHref } from '@people/utils/people-href'
import { buildCatalogHref } from '@utils/entity-route'
import { formatPersonName } from '@utils/person-name'
import type { ArticleSection, SectionName, SectionRow } from './types'

const STAFF_ROLES = [
  'Original Creator',
  'Director',
  'Series Composition',
  'Character Design',
]
const MAX_ROWS = 4
const MAX_PER_ROLE = 3
const UPCOMING = 'Not yet aired'

/** Whether this person, as the catalog names them, may be listed. */
export type Listed = (name: string) => boolean

const cast = async (id: number, isListed: Listed, isNamed: Voices) => {
  const { value } = await animeCharacterService.getAnimeCharacters(id)
  return value
    .filter((c) => c.role === 'Main')
    .slice(0, MAX_ROWS)
    .flatMap((c): SectionRow[] => {
      const { name, malId } = c
      const { actor, all } = voiceOf(name ?? '', c.voiceActors, isNamed)
      if (!name || all.length === 0) return []
      if (!isListed(name) || (actor && !isListed(actor.person.name))) return []
      return [
        {
          name: formatPersonName(name),
          href: buildCharacterHref({ malId, name }),
          image: c.imageUrl,
          thumb: 'portrait',
          ...(actor && {
            person: {
              name: formatPersonName(actor.person.name),
              href: buildPersonHref(actor.person),
            },
          }),
        },
      ]
    })
}

const staff = async (id: number, isListed: Listed) => {
  const { value } = await animeStaffService.getAnimeStaff(id)
  /** One row each: whoever holds two roles is listed once, with both. */
  const rows = new Map<string, SectionRow>()
  for (const role of STAFF_ROLES) {
    const people = value
      .filter((s) => s.positions.includes(role))
      .filter(({ person }) => isListed(person.name))
    for (const { person } of people.slice(0, MAX_PER_ROLE)) {
      const href = buildPersonHref(person)
      const before = rows.get(href)?.meta
      rows.set(href, {
        name: formatPersonName(person.name),
        href,
        image: person.imageUrl,
        thumb: 'portrait',
        meta: before ? `${before}, ${role}` : role,
      })
    }
  }
  return [...rows.values()]
}

const SLOTS = { opening: 'Opening', ending: 'Ending', unknown: 'Theme' }

const songs = async (id: number, isListed: Listed) => {
  const input = { malId: id, page: 1, limit: 8 }
  const { value } = await animeMusicService.getMusicPage(input)
  return value.list.map((song): SectionRow => {
    const artists = song.artists.map(({ name }) => name).filter(isListed)
    return {
      name: song.title,
      href: buildCatalogHref('music', song.id, song.title),
      image: song.coverUrl,
      thumb: 'square',
      meta: [SLOTS[song.type], artists.map(formatPersonName).join(', ')]
        .filter(Boolean)
        .join(' · '),
    }
  })
}

/** Up to two that aired before, this one, and the next one announced. */
const seasons = async (id: number) => {
  // The full read first: it refuses an adult or missing anime.
  await animeFullService.getAnimeFullByMalId(id)
  const chain = await animeWatchOrderService.getWatchOrder(id)
  const at = chain.findIndex((e) => e.malId === id)
  if (at === -1) return []
  const earlier = chain
    .slice(0, at)
    .filter((e) => e.status !== UPCOMING)
    .slice(-2)
  const next = chain.slice(at + 1).find((e) => e.status === UPCOMING)
  const all = [...earlier, chain[at], ...(next ? [next] : [])]
  if (all.length < 2) return []
  return all.map(
    (e): SectionRow => ({
      name: e.title,
      titleEnglish: e.titleEnglish,
      titleJapanese: e.titleJapanese,
      href: e.href,
      image: e.smallImageUrl,
      thumb: 'portrait',
      meta: [e.premiered, e.episodes && `${e.episodes} episodes`]
        .filter(Boolean)
        .join(' · '),
    })
  )
}

const LISTS = { staff, songs, seasons }

export const animeSection = async (
  id: number,
  name: Exclude<SectionName, 'works'>,
  isListed: Listed,
  isNamed: Voices
): Promise<ArticleSection> => {
  if (name === 'cast') return { rows: await cast(id, isListed, isNamed) }
  if (name !== 'synopsis') return { rows: await LISTS[name](id, isListed) }
  const { value } = await animeFullService.getAnimeFullByMalId(id)
  return { text: synopsisOf(value.synopsis) }
}
