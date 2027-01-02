/**
 * Builds what the cast receiver is asked to play.
 *
 * @module domains/player/cast/receiver/util
 * @remarks
 * The receiver runs on the TV, outside this page: it needs absolute URLs on
 * an origin it can reach over HTTPS. Stream URLs stay the signed, expiring
 * `/api/stream` ones the page already plays; only the origin is added.
 */
import type { CastMetadata, CastTarget } from '@player/types'
import {
  CONTENT_TYPES,
  FALLBACK_CONTENT_TYPE,
  UNREACHABLE_HOSTS,
} from '@player/cast/constants'
import type { ReceiverMedia } from '@player/cast/types'

/** Receiver content type for a source format. */
export const toContentType = (format: string): string =>
  CONTENT_TYPES[format.toLowerCase()] ?? FALLBACK_CONTENT_TYPE

/** `true` when a TV can load media from `origin` (public HTTPS host). */
export const isReceiverReachable = (origin: string): boolean => {
  try {
    const { protocol, hostname } = new URL(origin)
    return protocol === 'https:' && !UNREACHABLE_HOSTS.test(hostname)
  } catch {
    return false
  }
}

const absolute = (url: string, origin: string): string =>
  new URL(url, origin).href

/** `metadata` with every image URL on the receiver origin. */
const rebaseMetadata = (
  metadata: CastMetadata,
  origin: string
): CastMetadata => ({
  ...metadata,
  images: metadata.images.map((image) => absolute(image, origin)),
})

/**
 * Receiver media for the current target.
 *
 * @param target - What the engine plays now
 * @param origin - Origin of this page, the base of relative URLs
 * @returns The media, or `undefined` when the receiver cannot reach `origin`
 */
export const buildReceiverMedia = (
  target: CastTarget,
  origin: string
): ReceiverMedia | undefined => {
  if (!isReceiverReachable(origin)) return undefined
  const textTracks = target.textTracks?.map((track) => ({
    ...track,
    url: absolute(track.url, origin),
  }))
  return {
    contentUrl: absolute(target.url, origin),
    contentType: toContentType(target.format),
    title: target.title,
    subtitle: target.subtitle,
    artworkUrl: target.artworkUrl && absolute(target.artworkUrl, origin),
    ...(target.metadata && {
      metadata: rebaseMetadata(target.metadata, origin),
    }),
    startAt: target.position,
    ...(target.tv && {
      tv: {
        ...target.tv,
        ...(target.tv.storyboardUrl && {
          storyboardUrl: absolute(target.tv.storyboardUrl, origin),
        }),
      },
    }),
    ...(textTracks?.length && {
      textTracks,
      activeTextLanguage: target.activeTextLanguage,
    }),
  }
}
