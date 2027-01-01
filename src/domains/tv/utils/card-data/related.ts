/**
 * Cards of what surrounds a work: its relatives, its cast and its songs.
 *
 * @module domains/tv/utils/card-data/related
 */
import type {
  AnimeCard,
  AnimeCharacter,
  AnimeMusicItem,
  AnimeWatchOrderEntry,
} from '@anime/types'
import type { MangaCard } from '@manga/types'
import {
  tvAnimeHref,
  tvEntityHref,
  tvMangaHref,
  tvMusicHref,
} from '@tv/utils/tv-href'
import type { TvCardData } from './util'

/** Cards drawn in a rail of a work: the rest stay on the site. */
export const TV_RELATED_LIMIT = 24

/** A work with the line that says why it is there instead of its score. */
export const mapRelatedCard = (
  catalog: 'anime' | 'manga',
  card: Pick<
    AnimeCard | MangaCard,
    'malId' | 'title' | 'titleEnglish' | 'titleJapanese' | 'imageUrl'
  >,
  meta: string
): TvCardData => ({
  href: catalog === 'anime' ? tvAnimeHref(card.malId) : tvMangaHref(card.malId),
  title: card.title,
  titleEnglish: card.titleEnglish,
  titleJapanese: card.titleJapanese,
  imageUrl: card.imageUrl,
  meta,
  shape: 'poster',
})

/** The seasons of a story, numbered; the one on screen is left in place. */
export const mapOrderCards = (
  entries: readonly AnimeWatchOrderEntry[]
): TvCardData[] =>
  entries.map((entry) => ({
    href: tvAnimeHref(entry.malId),
    title: entry.title,
    titleEnglish: entry.titleEnglish,
    titleJapanese: entry.titleJapanese,
    imageUrl: entry.smallImageUrl.replace('/small', '/large'),
    meta: [`${entry.position}`, entry.type, entry.premiered]
      .filter(Boolean)
      .join(' · '),
    shape: 'poster',
    isCurrent: entry.isCurrent,
  }))

export const mapCastCards = (
  cast: readonly AnimeCharacter[],
  toRole: (role: string) => string
): TvCardData[] =>
  cast.slice(0, TV_RELATED_LIMIT).map((character) => ({
    href: tvEntityHref('character', character.malId),
    title: character.name ?? '',
    imageUrl: character.imageUrl ?? '',
    meta: character.role ? toRole(character.role) : '',
    shape: 'poster',
  }))

/** Openings and endings that can be played. */
export const mapThemeCards = (
  themes: readonly AnimeMusicItem[],
  toName: (theme: AnimeMusicItem) => string
): TvCardData[] =>
  themes
    .filter(({ audioUrl }) => audioUrl)
    .map((theme) => ({
      href: tvMusicHref(theme.id),
      title: theme.title,
      imageUrl: theme.coverUrl,
      meta: [toName(theme), theme.artists.map(({ name }) => name).join(', ')]
        .filter(Boolean)
        .join(' · '),
      shape: 'square',
    }))
