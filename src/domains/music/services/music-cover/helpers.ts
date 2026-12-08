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

/** Reads the album art of a Spotify oEmbed payload. */
export const pickSpotifyThumbnail = (payload: unknown): string | undefined =>
  spotifyOembedSchema.safeParse(payload).data?.thumbnail_url
