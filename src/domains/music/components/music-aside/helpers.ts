/**
 * @module domains/music/components/music-aside/helpers
 * @remarks Rows of the song information card.
 */
import type { MusicPageData } from '@music/mappers/music-page'

/** One label/value row; `href` makes the value a link. */
export interface InfoRow {
  label: string
  value: string
  href?: string
}

const getLyricsValue = (lyrics: MusicPageData['lyrics']): string => {
  if (!lyrics) return 'Sin letra'
  return lyrics.synced ? 'Sincronizada' : 'Sin sincronizar'
}

/** Rows with data, in display order: what it is, where, who, then the files. */
export const buildInfoRows = (page: MusicPageData): InfoRow[] => {
  const [artist] = page.artists
  const rows: (InfoRow | undefined)[] = [
    { label: 'Tipo', value: page.kindLabel },
    page.anime
      ? { label: 'Anime', value: page.anime.title, href: page.anime.href }
      : undefined,
    artist && { label: 'Artista', value: artist.name, href: artist.href },
    page.album ? { label: 'Álbum', value: page.album } : undefined,
    page.releaseYear
      ? { label: 'Año', value: String(page.releaseYear) }
      : undefined,
    page.duration ? { label: 'Duración', value: page.duration } : undefined,
    { label: 'Versiones', value: String(page.versions.length) },
    page.resolutionsLabel
      ? { label: 'Calidades', value: page.resolutionsLabel }
      : undefined,
    { label: 'Letra', value: getLyricsValue(page.lyrics) },
  ]
  return rows.filter((row): row is InfoRow => row !== undefined)
}
