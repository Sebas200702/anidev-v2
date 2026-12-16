/**
 * Pure helpers of the song cover lookup: request URLs and payload readers.
 *
 * @module domains/music/services/music-cover/helpers
 */
import { z } from 'zod'
import {
  ITUNES_ARTWORK_SIZE,
  ITUNES_DEFAULT_COUNTRY,
  ITUNES_SEARCH_COUNTRY,
} from '@music/constants'

const itunesResultsSchema = z.object({
  results: z.array(z.object({ artworkUrl100: z.string().optional() })),
})

const spotifyOembedSchema = z.object({ thumbnail_url: z.string() })

/** iTunes lookup of one track id in its store (`jp`, `us`, …). */
export const buildItunesLookupUrl = (trackId: string, country: string | null) =>
  `https://itunes.apple.com/lookup?${new URLSearchParams({
    id: trackId,
    country: country ?? ITUNES_DEFAULT_COUNTRY,
  })}`

/** iTunes search for the best song match of a title and artist. */
export const buildItunesSearchUrl = (title: string, artist: string) =>
  `https://itunes.apple.com/search?${new URLSearchParams({
    term: `${title} ${artist}`.trim(),
    entity: 'song',
    limit: '1',
    country: ITUNES_SEARCH_COUNTRY,
  })}`

/** Spotify oEmbed endpoint for a public track link. */
export const buildSpotifyOembedUrl = (trackUrl: string) =>
  `https://open.spotify.com/oembed?${new URLSearchParams({ url: trackUrl })}`

/**
 * Reads the first artwork of an iTunes lookup/search payload.
 *
 * @returns The artwork upscaled to {@link ITUNES_ARTWORK_SIZE} (the CDN
 * serves any `{n}x{n}bb` size), or `undefined` for no result / bad payload
 */
export const pickItunesArtwork = (payload: unknown): string | undefined => {
  const parsed = itunesResultsSchema.safeParse(payload)
  const artwork = parsed.data?.results.find(
    ({ artworkUrl100 }) => artworkUrl100
  )?.artworkUrl100
  return artwork?.replace(
    /\/\d+x\d+bb\./,
    `/${ITUNES_ARTWORK_SIZE}x${ITUNES_ARTWORK_SIZE}bb.`
  )
}

/**
 * Spotify album art ids embed their edge: `ab67616d00004851` (64px),
 * `ab67616d00001e02` (300px, what oEmbed returns) and `ab67616d0000b273`
 * (640px). Swapping the prefix serves the same art at 640px.
 */
const SPOTIFY_SMALL_ART = /\/ab67616d0000(?:4851|1e02)/
const SPOTIFY_LARGE_ART = '/ab67616d0000b273'

/** Upgrades a Spotify album art URL to its 640px variant; others pass. */
export const toLargeSpotifyArtwork = (url: string): string =>
  url.replace(SPOTIFY_SMALL_ART, SPOTIFY_LARGE_ART)

/** Reads the album art of a Spotify oEmbed payload, at 640px. */
export const pickSpotifyThumbnail = (payload: unknown): string | undefined => {
  const url = spotifyOembedSchema.safeParse(payload).data?.thumbnail_url
  return url && toLargeSpotifyArtwork(url)
}
