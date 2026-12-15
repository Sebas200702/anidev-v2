/**
 * Types of the song details page view model.
 *
 * @module domains/music/mappers/song-details/types
 */
import type { EntityInfoRow, EntityStat } from '@components/entity-page'
import type {
  ArtistEntityBlock,
  ArtistSong,
} from '@music/mappers/song-page-blocks'
import type { ArtistDetail, MusicDetails } from '@music/types'
import type { AnimeThemeWithCredits } from '@music/types/music-db-types'

/** What the page route knows about the song. */
export interface SongDetailsInput {
  musicId: number
  details: Pick<
    MusicDetails,
    'title' | 'typeCode' | 'artist' | 'versions' | 'streams'
  >
  anime?: { malId: number; title: string; href: string }
  artistHref?: string
  /** Themes of the song's anime. */
  themes: readonly AnimeThemeWithCredits[]
  /** Other songs of the credited artist. */
  artistSongs: readonly ArtistSong[]
  /** Small cover URL of a song id. */
  coverFor: (musicId: number) => string
  /** Record of the credited artist; `null` without one. */
  artist: ArtistDetail | null
}

/** A song of a list section, linked to its own details page. */
export interface SongLink {
  id: number
  title: string
  href: string
  imageUrl?: string
}

/** A theme of the same anime. */
export interface ThemeLink extends SongLink {
  /** `OP 1`, `ED 2`. */
  label: string
  /** Credited artists. */
  subtitle?: string
  /** The song the page is about. */
  isCurrent: boolean
}

/** One version and its video qualities, best first. */
export interface SongVersion {
  label: string
  resolutions: string[]
}

/** A store link with its display name (`Apple Music`). */
export interface StoreLink {
  provider: string
  label: string
  url: string
}

/** Everything the details page renders, besides the hero image. */
export interface SongDetailsView {
  kicker: string
  subtitle?: string
  stat?: EntityStat
  info: EntityInfoRow[]
  versions: SongVersion[]
  themes: ThemeLink[]
  artistSongs: SongLink[]
  stores: StoreLink[]
  /** Horizontal card of the credited artist. */
  artistEntity?: ArtistEntityBlock
}
