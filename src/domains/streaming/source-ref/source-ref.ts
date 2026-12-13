/**
 * Composite source reference — the stable key of a cached source.
 *
 * @module domains/streaming/source-ref/source-ref
 * @remarks
 * Sources are no longer rows with a serial id: they live in a 24h cache
 * keyed by episode. A source is identified by `{episodeId}.{provider}.{audio}`
 * (the same triple the scraper dedupes on), which survives a refresh of its
 * link. The signer, `/api/stream` and the failure memory treat it as an
 * opaque URL-safe string.
 */
import {
  PROVIDER_KEY_PATTERN,
  type SOURCE_AUDIO_TRACKS,
  SOURCE_REF_PATTERN,
} from './constants'

/** Parsed parts of a source ref. */
export interface SourceRefParts {
  episodeId: number
  provider: string
  audio: (typeof SOURCE_AUDIO_TRACKS)[number]
}

/**
 * Builds the ref of a source.
 *
 * @returns The ref, or `undefined` when the provider key is not URL-safe
 * (such a source cannot be addressed and is skipped by callers)
 */
export const buildSourceRef = (
  episodeId: number,
  provider: string,
  audio: string
): string | undefined => {
  if (!PROVIDER_KEY_PATTERN.test(provider)) return undefined
  const ref = `${episodeId}.${provider}.${audio}`
  return SOURCE_REF_PATTERN.test(ref) ? ref : undefined
}

/** Whether `value` has the shape of a source ref. */
export const isSourceRef = (value: string): boolean =>
  SOURCE_REF_PATTERN.test(value)

/** Parses a ref; `undefined` when malformed. */
export const parseSourceRef = (value: string): SourceRefParts | undefined => {
  if (!SOURCE_REF_PATTERN.test(value)) return undefined
  const [episodeText = '', provider = '', audio = ''] = value.split('.')
  return {
    episodeId: Number(episodeText),
    provider,
    audio: audio as SourceRefParts['audio'],
  }
}
