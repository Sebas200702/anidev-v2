/**
 * Catalog cards as favourite items. Runs on the server for the first paint
 * and in the browser for search results.
 *
 * @module domains/user/mappers/favorite-item/mapper
 */
import { toSizedMediaUrl } from '@utils/media-variant'
import type {
  AnimeFavoriteInput,
  FavoriteGroup,
  FavoriteItem,
  MangaFavoriteInput,
  MusicFavoriteInput,
} from './types'

/** Cover width that stays sharp on a card at 2x density. */
const COVER_WIDTH = 320

const toMeta = (...parts: (string | number | null | undefined | false)[]) =>
  parts.filter(Boolean).join(' · ')

const toScore = (score: number | null | undefined) =>
  score ? score.toFixed(1) : ''

export const toAnimeFavorite = (card: AnimeFavoriteInput): FavoriteItem => ({
  key: `anime:${card.malId}`,
  title: card.title,
  titleEnglish: card.titleEnglish ?? null,
  titleJapanese: card.titleJapanese ?? null,
  artist: '',
  meta: toMeta(
    card.type,
    card.year,
    (card.episodes ?? 0) > 1 && `${card.episodes} EP`
  ),
  imageUrl: toSizedMediaUrl(card.imageUrl, COVER_WIDTH),
  score: toScore(card.score),
})

export const toMangaFavorite = (card: MangaFavoriteInput): FavoriteItem => ({
  key: `manga:${card.malId}`,
  title: card.title,
  titleEnglish: card.titleEnglish ?? null,
  titleJapanese: card.titleJapanese ?? null,
  artist: '',
  meta: toMeta(card.type, card.year, card.chapters && `${card.chapters} CH`),
  imageUrl: toSizedMediaUrl(card.imageUrl, COVER_WIDTH),
  score: toScore(card.score),
})

export const toMusicFavorite = (card: MusicFavoriteInput): FavoriteItem => ({
  key: `music:${card.id}`,
  title: card.title,
  artist: card.artists.map(({ name }) => name).join(', '),
  meta: card.anime?.title ?? '',
  imageUrl: toSizedMediaUrl(card.coverUrl, COVER_WIDTH),
  score: '',
})

/**
 * Trims the groups of one tab.
 *
 * @param groups - Candidates per group, best first
 * @param limit - Items kept per group
 * @returns The groups without repeated items, minus the ones left empty
 */
export const groupFavorites = (
  groups: FavoriteGroup[],
  limit: number
): FavoriteGroup[] => {
  const seen = new Set<string>()
  return groups
    .map(({ title, items }) => {
      const fresh = items.filter(({ key }) => !seen.has(key)).slice(0, limit)
      for (const { key } of fresh) seen.add(key)
      return { title, items: fresh }
    })
    .filter(({ items }) => items.length > 0)
}
