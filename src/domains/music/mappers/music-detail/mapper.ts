/**
 * @module domains/music/mappers/music-detail/mapper
 * @remarks Maps music database rows into API-facing {@link MusicDetails} payloads, including
 * artist credits, version metadata, and nested playable resolutions.
 */
import type { MusicDetails } from '@music/types/music-details-types'
import type { MapMusicDetailInput } from './types'

/**
 * Builds a music detail object from related database records.
 *
 * @remarks Normalizes the database `type` column (`OP`, `ED`, `UNK`) into both a machine
 * `typeCode` and a human-readable `type` label (`opening`, `ending`, `unknown`). Unknown
 * or missing type values fall back to `UNK` / `unknown`.
 * @param input - Core music row plus artists, versions, and resolutions grouped by version ID
 * @returns Normalized {@link MusicDetails} payload ready for API responses and caching
 * @throws Does not throw; applies safe defaults for missing nullable fields
 * @see {@link MusicDetails} for the output shape
 * @see {@link musicService.getMusicDetailsById} for the orchestration entry point
 * @example
 * ```typescript
 * const details = mapMusicDetail({
 *   music,
 *   artists,
 *   versions,
 *   resolutionsByVersionId,
 * })
 *
 * console.log(details.type) // "opening" | "ending" | "unknown"
 * console.log(details.versions[0]?.resolutions[0]?.audioUrl)
 * ```
 */
export const mapMusicDetail = ({
  music,
  artists,
  versions,
  resolutionsByVersionId,
  streams,
}: MapMusicDetailInput): MusicDetails => {
  const typeCode: MusicDetails['typeCode'] =
    music.type === 'OP' || music.type === 'ED' || music.type === 'UNK'
      ? music.type
      : 'UNK'

  let type: MusicDetails['type'] = 'unknown'
  if (typeCode === 'OP') type = 'opening'
  else if (typeCode === 'ED') type = 'ending'

  return {
    title: music.title ?? 'Unknown Title',
    type,
    typeCode,
    album: music.album?.trim() || null,
    releaseDate: music.releaseDate ?? null,
    artist: artists.map((artist) => ({
      id: artist.id,
      malId: artist.malId ?? null,
      name: artist.name ?? 'Unknown Artist',
    })),
    streams: streams.map((stream) => ({
      provider: stream.provider,
      url: stream.url,
      externalId: stream.externalId,
      country: stream.country,
    })),
    versions: versions.map((version) => {
      const resList = resolutionsByVersionId[version.versionId] ?? []

      return {
        id: version.id,
        musicId: version.musicId,
        version: version.version,
        versionId: version.versionId,
        resolutions: resList.map((r) => ({
          id: r.id,
          audioUrl: r.audioUrl ?? null,
          videoUrl: r.videoUrl ?? null,
          resolution: r.resolution,
          songId: r.songId,
        })),
      }
    }),
  }
}
