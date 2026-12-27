/**
 * Song cover resolution for music themes.
 *
 * @module domains/music/services/music-cover/service
 * @remarks
 * Covers are not stored: each theme's art is found on demand, from the most
 * to the least exact source, and the answer is cached:
 * 1. iTunes lookup of the Apple Music track id from its store link;
 * 2. Spotify oEmbed of the Spotify track link;
 * 3. iTunes search by title and credited artist.
 * A found cover is kept {@link CacheTtl.VeryLong}; a miss is remembered
 * {@link CacheTtl.Long} so unknown songs do not hammer the stores.
 * @see {@link resolveMediaAssets} — serves it as `/media/music/{id}/cover`
 */
import { cacheGet, cacheSet } from '@lib/cache'
import { CacheKeyPrefix, CacheTtl } from '@lib/cache/config'
import { musicRepository } from '@music/repositories/music'
import { musicRelationRepository } from '@music/repositories/music-relation'
import { musicStreamRepository } from '@music/repositories/music-stream'
import type { MusicStreamDB } from '@music/types/music-db-types'
import { fetchJson } from './fetch-json'
import {
  buildItunesLookupUrl,
  buildItunesSearchUrl,
  buildSpotifyOembedUrl,
  pickItunesArtwork,
  pickSpotifyThumbnail,
  toLargeSpotifyArtwork,
} from './helpers'

type CachedCover = { url: string | null }

const coverKey = (musicId: number) => `${CacheKeyPrefix.MusicCover}:${musicId}`

const findStream = (streams: MusicStreamDB[], provider: string) =>
  streams.find((stream) => stream.provider === provider)

const lookUpCover = async (musicId: number, title: string) => {
  const [streams, artists] = await Promise.all([
    musicStreamRepository.findStreamsByMusicId(musicId),
    musicRelationRepository.findArtistsByMusicId(musicId),
  ])
  const apple = findStream(streams, 'apple')
  if (apple?.externalId) {
    const cover = pickItunesArtwork(
      await fetchJson(buildItunesLookupUrl(apple.externalId, apple.country))
    )
    if (cover) return cover
  }
  const spotify = findStream(streams, 'spotify')
  if (spotify) {
    const cover = pickSpotifyThumbnail(
      await fetchJson(buildSpotifyOembedUrl(spotify.url))
    )
    if (cover) return cover
  }
  const artist = artists[0]?.name ?? ''
  return pickItunesArtwork(await fetchJson(buildItunesSearchUrl(title, artist)))
}

/** Resolves song cover art for music themes. */
export const musicCoverService = {
  /**
   * The remembered answer of {@link resolveCoverUrl}, without looking it up:
   * `null` for a remembered miss, `undefined` when nothing is remembered.
   */
  async peekCoverUrl(musicId: number): Promise<string | null | undefined> {
    const cached = await cacheGet<CachedCover>(coverKey(musicId))
    if (!cached) return undefined
    return cached.url ? toLargeSpotifyArtwork(cached.url) : null
  },

  /**
   * Finds the cover art URL of a music theme.
   *
   * @param musicId - Internal music identifier
   * @returns Absolute upstream image URL, or `undefined` when no source has
   * one (or the music does not exist)
   * @throws {InfraError} When the database is unavailable
   * @example
   * ```typescript
   * await musicCoverService.resolveCoverUrl(3434)
   * // 'https://is1-ssl.mzstatic.com/image/thumb/…/600x600bb.jpg'
   * ```
   */
  async resolveCoverUrl(musicId: number): Promise<string | undefined> {
    const key = coverKey(musicId)
    const cached = await cacheGet<CachedCover>(key)
    // Covers cached before the 640px upgrade still hold the 300px art.
    if (cached)
      return cached.url ? toLargeSpotifyArtwork(cached.url) : undefined

    const music = await musicRepository.getMusicById(musicId)
    if (!music) return undefined

    const url = (await lookUpCover(musicId, music.title ?? '')) ?? null
    await cacheSet<CachedCover>(
      key,
      { url },
      { ttlSeconds: url ? CacheTtl.VeryLong : CacheTtl.Long }
    )
    return url ?? undefined
  },
}
