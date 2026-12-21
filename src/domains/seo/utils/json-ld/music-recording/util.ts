/**
 * schema.org `MusicRecording` node of a song.
 *
 * @module domains/seo/utils/json-ld/music-recording/util
 */
import {
  absoluteUrl,
  type JsonLdLink,
  type JsonLdNode,
  pruneJsonLd,
} from '@seo/utils/json-ld/shared'

/** Input of {@link buildMusicRecordingJsonLd}. */
export interface MusicRecordingJsonLdInput {
  baseUrl: string
  url: string
  title: string
  coverPath?: string | null
  artists: readonly JsonLdLink[]
  /** Only when the catalog knows the album. */
  albumName?: string | null
}

/** `MusicRecording` node; empty fields are omitted. */
export const buildMusicRecordingJsonLd = (
  input: MusicRecordingJsonLdInput
): JsonLdNode =>
  pruneJsonLd({
    '@type': 'MusicRecording',
    name: input.title,
    url: absoluteUrl(input.baseUrl, input.url),
    image: absoluteUrl(input.baseUrl, input.coverPath),
    byArtist: input.artists.map(({ name, path }) => ({
      '@type': 'MusicGroup',
      name,
      url: absoluteUrl(input.baseUrl, path),
    })),
    inAlbum: input.albumName
      ? { '@type': 'MusicAlbum', name: input.albumName }
      : undefined,
  })
