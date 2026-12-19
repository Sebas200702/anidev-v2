/**
 * Pure helpers for the anime-music service.
 *
 * @module domains/music/services/anime-music/helpers
 */
import { MUSIC_STREAM_PROVIDERS } from '@music/constants'
import type {
  AnimeThemeArtist,
  AnimeThemeDB,
  AnimeThemeStream,
  MusicArtistDB,
  MusicStreamDB,
} from '@music/types/music-db-types'

type ArtistRow = Pick<MusicArtistDB, 'name' | 'malId'> & { musicId: number }

/**
 * Order- and romanization-insensitive key for an artist name:
 * `Nakagawa Shouko` and `Shoko Nakagawa` both give `nakagawa shoko`.
 */
const toNameKey = (name: string) =>
  name
    .toLowerCase()
    .replaceAll('ou', 'o')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .toSorted((a, b) => a.localeCompare(b))
    .join(' ')

/** Unlinked credits that only repeat a linked artist under another spelling. */
const isAlias = (credit: AnimeThemeArtist, credits: AnimeThemeArtist[]) =>
  credit.malId == null &&
  credits.some(
    ({ malId, name }) =>
      malId != null && toNameKey(name) === toNameKey(credit.name)
  )

const dedupeCredits = (credits: AnimeThemeArtist[]) => {
  const seen = new Set<string>()
  return credits.filter((credit) => {
    const identity = String(credit.malId ?? toNameKey(credit.name))
    if (seen.has(identity) || isAlias(credit, credits)) return false
    seen.add(identity)
    return true
  })
}

/**
 * Attaches the credited artists to each theme, in row order.
 *
 * @remarks
 * Alias rows of one person collapse to the first credit: rows sharing a MAL
 * id (`Lil\`B`/`Lil'B`), repeated unlinked names, and unlinked spellings of a
 * linked artist (`Shoko Nakagawa` next to the linked `Shouko Nakagawa`).
 *
 * @param themes - Themes from `findMusicByAnimeId`
 * @param artists - Rows from `findArtistsByMusicIds` for those themes
 * @returns Each theme with `artists` (empty when none is linked)
 */
export const attachArtists = (
  themes: AnimeThemeDB[],
  artists: ArtistRow[]
): Array<AnimeThemeDB & { artists: AnimeThemeArtist[] }> => {
  const byMusic = new Map<number, AnimeThemeArtist[]>()
  for (const { musicId, name, malId } of artists) {
    const list = byMusic.get(musicId) ?? []
    list.push({ name, malId })
    byMusic.set(musicId, list)
  }
  return themes.map((theme) => ({
    ...theme,
    artists: dedupeCredits(byMusic.get(theme.id) ?? []),
  }))
}

/** Store order of the theme row: Spotify, Apple Music, Amazon Music. */
const storeOrder: readonly string[] = MUSIC_STREAM_PROVIDERS

const storeRank = (provider: string) => {
  const rank = storeOrder.indexOf(provider)
  return rank === -1 ? storeOrder.length : rank
}

/**
 * Groups store links by music ID, one link per provider.
 *
 * @remarks MAL lists a store once per country (`apple` jp and us); the first
 * row of each provider wins, and providers follow {@link MUSIC_STREAM_PROVIDERS}.
 *
 * @param streams - Rows from `findStreamsByMusicIds`
 * @returns Store links keyed by music ID (IDs without links are absent)
 */
export const groupStreamsByMusicId = (
  streams: MusicStreamDB[]
): Record<number, AnimeThemeStream[]> => {
  const byMusic = new Map<number, Map<string, string>>()
  for (const { musicId, provider, url } of streams) {
    const links = byMusic.get(musicId) ?? new Map<string, string>()
    if (!links.has(provider)) links.set(provider, url)
    byMusic.set(musicId, links)
  }
  const grouped: Record<number, AnimeThemeStream[]> = {}
  for (const [musicId, links] of byMusic) {
    grouped[musicId] = [...links]
      .map(([provider, url]) => ({ provider, url }))
      .toSorted((a, b) => storeRank(a.provider) - storeRank(b.provider))
  }
  return grouped
}

/**
 * Attaches one store link per provider to each theme.
 *
 * @param themes - Themes (already carrying their artists)
 * @param streams - Rows from `findStreamsByMusicIds` for those themes
 * @returns Each theme with `streams` (empty when it has no store link)
 * @see {@link groupStreamsByMusicId}
 */
export const attachStreams = <Theme extends AnimeThemeDB>(
  themes: Theme[],
  streams: MusicStreamDB[]
): Array<Theme & { streams: AnimeThemeStream[] }> => {
  const byMusic = groupStreamsByMusicId(streams)
  return themes.map((theme) => ({
    ...theme,
    streams: byMusic[theme.id] ?? [],
  }))
}
