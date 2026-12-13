/**
 * @module domains/music/mappers/music-page/types
 * @remarks The presentation model of the song page (`/music/:id/:slug`). It
 * holds ready-to-render values: labels, hrefs and URLs, so the components only
 * lay them out.
 */
import type { MusicLyrics } from '@music/services/music-lyrics/types'

/** One credited artist. `href` is absent when there is no page for them. */
export interface MusicPageArtist {
  name: string
  href?: string
}

/** The anime a song belongs to. */
export interface MusicPageAnime {
  malId: number
  title: string
  japaneseTitle?: string
  href: string
  imageUrl: string
  /** `TV · 28 episodios`. */
  summary: string
  seasonLabel?: string
}

/** A row of "Aparece en": one anime and where the theme sits in it. */
export interface MusicPageAppearance extends MusicPageAnime {
  badge?: string
  /** The stored episodes text, shown as written; absent when empty. */
  episodesText?: string
}

/** One resolution of a version and the files it has. */
export interface MusicPageResolution {
  /** What the viewer reads (`720p`). */
  label: string
  /** What the player asks for (the stored value). */
  value: string
  hasAudio: boolean
  hasVideo: boolean
}

/** One version (V1, V2…) and its resolutions. */
export interface MusicPageVersion {
  number: number
  label: string
  resolutions: MusicPageResolution[]
}

/** A song row of "Más de …" and "Temas de …". */
export interface MusicPageSong {
  id: number
  title: string
  href: string
  coverUrl: string
  badge?: string
  artists: MusicPageArtist[]
  /** Anime title, shown under the song in the artist list. */
  animeTitle?: string
  animeHref?: string
  isCurrent: boolean
}

/** A list of songs and how many exist in total. */
export interface MusicPageSongList {
  title: string
  total: number
  items: MusicPageSong[]
  /** Page with the full list (anime music tab, artist search). */
  viewAllHref?: string
}

/** A store where the song can be heard. */
export interface MusicPageStore {
  provider: string
  label: string
  url: string
}

/** A playlist row of the aside; `href` is absent until the page exists. */
export interface MusicPagePlaylist {
  id: number
  name: string
  href: string
  caption: string
}

/** Search-engine facing values. */
export interface MusicPageSeo {
  title: string
  description: string
  canonicalPath: string
  imageUrl: string
}

/** Everything the song page renders. */
export interface MusicPageData {
  id: number
  title: string
  slug: string
  /** Canonical path, `/music/:id/:slug`. */
  href: string
  typeCode: 'OP' | 'ED' | 'UNK'
  kindLabel: string
  badge?: string
  artists: MusicPageArtist[]
  coverUrl: string
  bannerUrl?: string
  anime: MusicPageAnime | null
  appearances: MusicPageAppearance[]
  duration?: string
  durationSeconds?: number
  album?: string
  releaseYear?: number
  releaseDate?: string
  versions: MusicPageVersion[]
  hasVideo: boolean
  hasFiles: boolean
  resolutionsLabel?: string
  stores: MusicPageStore[]
  lyrics: MusicLyrics | null
  playCount: number
  likeCount: number
  isLiked: boolean
  playlists: MusicPagePlaylist[]
  artistSongs: MusicPageSongList | null
  animeSongs: MusicPageSongList | null
  seo: MusicPageSeo
}
