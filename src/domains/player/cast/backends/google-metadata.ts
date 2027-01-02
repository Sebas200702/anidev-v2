/**
 * Maps receiver media to the Google Cast metadata classes.
 *
 * @module domains/player/cast/backends/google-metadata
 * @remarks
 * The Default Media Receiver reads `title`, `subtitle` and `images` from any
 * metadata type; the typed classes add the fields other receivers and the
 * Home screen use. Images are only set when there is one, so an item with no
 * artwork never sends an empty or broken URL.
 * @see https://developers.google.com/cast/docs/reference/web_sender/chrome.cast.media.TvShowMediaMetadata
 * @see https://developers.google.com/cast/docs/reference/web_sender/chrome.cast.media.MusicTrackMediaMetadata
 */
import type { ReceiverMedia } from '@player/cast/types'
import type { CastGlobals, SdkMetadata } from './sdk-types'

/** Sets `key` on `target` only when `value` is present. */
const assignDefined = (
  target: object,
  values: Record<string, unknown>
): void => {
  for (const [key, value] of Object.entries(values))
    if (value !== undefined) (target as Record<string, unknown>)[key] = value
}

/** Metadata object of `media`: typed when it carries rich metadata. */
export const toSdkMetadata = (
  globals: CastGlobals,
  media: ReceiverMedia
): SdkMetadata => {
  const { media: api, Image } = globals.chrome.cast
  const { metadata } = media
  const toImages = (urls: readonly string[]) =>
    urls.length > 0 ? urls.map((url) => new Image(url)) : undefined
  if (metadata?.kind === 'episode') {
    const sdk = new api.TvShowMediaMetadata()
    assignDefined(sdk, {
      seriesTitle: metadata.seriesTitle,
      episode: metadata.episode,
      title: metadata.episodeTitle ?? media.title,
      // Phone notifications and Home read `subtitle` on every type.
      subtitle: metadata.seriesTitle,
      images: toImages(metadata.images),
    })
    return sdk
  }
  if (metadata?.kind === 'music') {
    const sdk = new api.MusicTrackMediaMetadata()
    assignDefined(sdk, {
      title: metadata.title,
      artist: metadata.artist,
      albumName: metadata.album,
      images: toImages(metadata.images),
    })
    return sdk
  }
  const sdk = new api.GenericMediaMetadata()
  assignDefined(
    sdk,
    metadata?.kind === 'manga'
      ? {
          title: metadata.title,
          subtitle: metadata.subtitle,
          images: toImages(metadata.images),
        }
      : {
          title: media.title,
          subtitle: media.subtitle,
          images: toImages(media.artworkUrl ? [media.artworkUrl] : []),
        }
  )
  return sdk
}
