/**
 * Edge warming of progressive (mp4) sources.
 *
 * @module domains/streaming/services/edge-warm/service
 * @remarks
 * The first viewer of an mp4 streams from origin through the direct URL while
 * this service fetches the cacheable `full` variant through the public site
 * origin, so the CDN stores the whole object. Once a complete `200` was read,
 * the source is flagged warm and later playback responses hand out the `full`
 * URL. Everything here is best effort: callers never see an error.
 */
import { env } from '@config/env'
import { logger } from '@utils/logger-util'
import {
  EDGE_WARM_FLAG_MAX_TTL_SECONDS,
  claimEdgeWarmLock,
  isEdgeWarm,
  markEdgeWarm,
} from '@streaming/cache/edge-warm'
import {
  EDGE_CHECK_TIMEOUT_MS,
  EDGE_WARM_MAX_CONCURRENT,
  EDGE_WARM_TIMEOUT_MS,
} from './constants'
import type { EdgeWarmRequest } from './types'

let activeWarms = 0

/** Reads the body to the end, discarding it; returns the byte count. */
const drainBody = async (response: Response): Promise<number> => {
  const reader = response.body?.getReader()
  if (!reader) return 0
  let bytes = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return bytes
    bytes += value.byteLength
  }
}

/** Whether the response carried the whole object, byte for byte. */
const isCompleteBody = (response: Response, bytes: number): boolean => {
  if (response.status !== 200) return false
  const declared = response.headers.get('content-length')
  return declared === null || Number(declared) === bytes
}

/** Whether the CDN cuts ranges of `url` out of its own copy. */
const isAtEdge = async (url: URL): Promise<boolean> => {
  const response = await fetch(url, {
    headers: { Range: 'bytes=0-0' },
    signal: AbortSignal.timeout(EDGE_CHECK_TIMEOUT_MS),
  })
  await response.body?.cancel().catch(() => {})
  return (
    response.status === 206 && response.headers.get('cf-cache-status') === 'HIT'
  )
}

/** Seconds the flag may live: until the URL expires, never past the edge TTL. */
const flagTtlSeconds = (expiry: string): number =>
  Math.min(
    Math.floor(Number(expiry) - Date.now() / 1000),
    EDGE_WARM_FLAG_MAX_TTL_SECONDS
  )

const warmOnce = async (request: EdgeWarmRequest): Promise<void> => {
  const { sourceId, expiry, path } = request
  const ttl = flagTtlSeconds(expiry)
  if (ttl <= 0) return
  const url = new URL(path, env.APP_BASE_URL)
  const response = await fetch(url, {
    headers: { Accept: '*/*', 'Accept-Encoding': 'identity' },
    signal: AbortSignal.timeout(EDGE_WARM_TIMEOUT_MS),
  })
  const bytes = await drainBody(response)
  if (!isCompleteBody(response, bytes)) {
    logger.warn(
      { sourceId, status: response.status, bytes },
      'Edge warm incomplete; not marked'
    )
    return
  }
  if (!(await isAtEdge(url))) {
    logger.warn(
      { sourceId },
      'Edge does not serve ranges of the file; not marked'
    )
    return
  }
  await markEdgeWarm(sourceId, expiry, ttl)
}

const runWarm = async (request: EdgeWarmRequest): Promise<void> => {
  activeWarms += 1
  try {
    if (!(await claimEdgeWarmLock(request.sourceId, request.expiry))) return
    await warmOnce(request)
  } finally {
    activeWarms -= 1
  }
}

/**
 * Edge-warm operations consumed by the playback minting.
 */
export const edgeWarmService = {
  /**
   * @param sourceId - Source ref
   * @param expiry - Unix-seconds expiry of the `full` URL
   * @returns `true` when the edge holds the whole object for that expiry
   */
  isWarm: (sourceId: string, expiry: string): Promise<boolean> =>
    isEdgeWarm(sourceId, expiry),

  /**
   * Starts a background warm without waiting for it.
   *
   * @remarks Never throws and never delays the caller. Skipped when the
   * process already runs the maximum of concurrent warms or another instance
   * holds the lock.
   */
  startWarm(request: EdgeWarmRequest): void {
    if (activeWarms >= EDGE_WARM_MAX_CONCURRENT) return
    runWarm(request).catch((error: unknown) => {
      logger.warn(
        { err: error, sourceId: request.sourceId },
        'Edge warm failed'
      )
    })
  },
}
