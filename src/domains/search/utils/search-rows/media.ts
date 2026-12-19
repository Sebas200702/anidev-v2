/**
 * Row mappers for the media catalogs: anime, manga and music.
 *
 * @module domains/search/utils/search-rows/media
 */
import { buildCatalogHref } from '@utils/entity-route'
import { isRaw, joinMeta, positive, text } from './guards'
import type { Raw } from './guards'
import type { QuickSearchRow, QuickSearchStream } from './types'

const score = (value: unknown) =>
  typeof value === 'number' ? String(value) : undefined

const upper = (value: unknown) => text(value).replaceAll('_', ' ').toUpperCase()

/** Anime: `TV · FALL 2023 · 28 EP · MADHOUSE`. */
const animeFacts = (raw: Raw) => {
  const year = positive(raw.year)
  const season = text(raw.season)
  const episodes = positive(raw.episodes)
  return [
    text(raw.type),
    season && year ? `${upper(season)} ${year}` : year,
    episodes && `${episodes} EP`,
    upper(raw.studio),
  ]
}

/** Manga: `MANGA · 2020 · 147 CH · 15 VOL`. */
const mangaFacts = (raw: Raw) => {
  const chapters = positive(raw.chapters)
  const volumes = positive(raw.volumes)
  return [
    upper(raw.type),
    positive(raw.year),
    chapters && `${chapters} CH`,
    volumes && `${volumes} VOL`,
  ]
}

/**
 * Anime and manga share the card shape: English title first, romaji (and
 * the manga's magazine) below, facts, status chip and score.
 */
export const toTitleRow = (
  type: 'anime' | 'manga',
  raw: Raw
): QuickSearchRow | null => {
  const romaji = text(raw.title)
  if (!romaji || typeof raw.malId !== 'number') return null
  const english = text(raw.titleEnglish)
  const japanese = text(raw.titleJapanese)
  const rank = positive(raw.rank)
  const subtitle = [
    english && english !== romaji ? romaji : '',
    text(raw.serialization),
  ]
    .filter(Boolean)
    .join(' · ')
  return {
    id: `${type}-${raw.malId}`,
    type,
    title: romaji,
    ...(english ? { titleEnglish: english } : {}),
    ...(japanese ? { titleJapanese: japanese } : {}),
    subtitle: subtitle || undefined,
    meta: joinMeta(type === 'anime' ? animeFacts(raw) : mangaFacts(raw)),
    status: text(raw.status) || undefined,
    score: score(raw.score),
    note: rank ? `#${rank} RANKED` : undefined,
    imageUrl: text(raw.smallImageUrl) || undefined,
    thumb: type === 'anime' ? 'poster' : 'book',
    href: buildCatalogHref(type, raw.malId, romaji),
  }
}

const toStreams = (value: unknown): QuickSearchStream[] =>
  Array.isArray(value)
    ? value
        .filter(isRaw)
        .map(({ provider, url }) => ({
          provider: text(provider),
          url: text(url),
        }))
        .filter(({ provider, url }) => provider && url)
    : []

/** Music: OP/ED badge, artists, the anime it belongs to, playback and the song page link. */
export const toMusicRow = (raw: Raw): QuickSearchRow | null => {
  const title = text(raw.title)
  if (!title || typeof raw.id !== 'number') return null
  const artists = Array.isArray(raw.artists)
    ? raw.artists.filter(isRaw).map((artist) => text(artist.name))
    : []
  const anime = isRaw(raw.anime) ? raw.anime : undefined
  const code = text(raw.typeCode)
  // A song with no theme version stays listed but cannot play.
  const isPlayable = raw.isPlayable !== false
  return {
    id: `music-${raw.id}`,
    type: 'music',
    title,
    subtitle: artists.filter(Boolean).join(', ') || undefined,
    meta: text(anime?.title),
    badge: code === 'OP' || code === 'ED' ? code : undefined,
    imageUrl: text(raw.coverUrl) || undefined,
    thumb: 'square',
    audioUrl: isPlayable ? text(raw.audioUrl) || undefined : undefined,
    ...(isPlayable ? {} : { isPlayable: false as const }),
    streams: toStreams(raw.streams),
    // The song's page (its player); its anime stays one click away there.
    href: buildCatalogHref('music', raw.id, title),
  }
}
