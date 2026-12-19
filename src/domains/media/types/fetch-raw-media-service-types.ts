/**
 * A raw media stream: the upstream stream plus its resolved source URL.
 *
 * @module domains/media/types/fetch-raw-media-service-types
 */
import type { FetchedMediaStream } from '@media/services/media-fetch'

export interface RawMediaStream extends FetchedMediaStream {
  src: string
}
