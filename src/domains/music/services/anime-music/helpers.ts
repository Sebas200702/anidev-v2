/**
 * Pure helpers for the anime-music service.
 *
 * @module domains/music/services/anime-music/helpers
 */
import type {
  AnimeThemeArtist,
  AnimeThemeDB,
  AnimeThemeWithArtists,
  MusicArtistDB,
} from '@music/types/music-db-types'

type ArtistRow = Pick<MusicArtistDB, 'name' | 'malId'> & { musicId: number }

/**
 * Order- and romanization-insensitive key for an artist name:
 * `Nakagawa Shouko` and `Shoko Nakagawa` both give `nakagawa shoko`.
 */
const toNameKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/ou/g, 'o')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .sort()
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
): AnimeThemeWithArtists[] => {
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
