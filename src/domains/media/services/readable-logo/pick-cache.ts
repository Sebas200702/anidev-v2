/**
 * Remembers which title logo variant the readable pick chose.
 *
 * @module domains/media/services/readable-logo/pick-cache
 */
import { fetchWithCachedPick } from '@media/services/cached-pick'
import type { MediaAsset } from '@media/types/media-types'
import { fetchLogoOnLight, fetchReadableLogo } from './service'

/**
 * {@link fetchReadableLogo} with its pick cached under `key`.
 *
 * @param key - Cache key of the logo slot (entity, id and source filter)
 * @param candidates - Logo assets in preference order
 * @param fetchBuffer - Fetch stage, injected for the pipeline
 * @returns The chosen asset and its bytes, or `undefined` when all are gone
 * @see {@link fetchWithCachedPick}
 */
export const fetchReadableLogoCached = (
  key: string,
  candidates: MediaAsset[],
  fetchBuffer: (src: string) => Promise<Buffer>
) => fetchWithCachedPick(key, candidates, fetchBuffer, fetchReadableLogo)

/** {@link fetchLogoOnLight} with its pick cached under `key`. */
export const fetchLogoOnLightCached = (
  key: string,
  candidates: MediaAsset[],
  fetchBuffer: (src: string) => Promise<Buffer>
) => fetchWithCachedPick(key, candidates, fetchBuffer, fetchLogoOnLight)
