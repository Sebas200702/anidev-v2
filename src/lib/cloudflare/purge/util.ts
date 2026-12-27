/**
 * Removes exact URLs from the Cloudflare edge cache.
 *
 * @module lib/cloudflare/purge/util
 * @remarks
 * Only `files` is ever sent: no `purge_everything`, tags, hosts or prefixes.
 * A call takes at most 100 URLs on the plans below Enterprise.
 * @see https://developers.cloudflare.com/api/resources/cache/methods/purge/
 */
import { env } from '@config/env'
import { logger } from '@utils/logger-util'

const API = 'https://api.cloudflare.com/client/v4/zones'
const MAX_FILES = 100
const TIMEOUT_MS = 8000

export type PurgeResult = 'purged' | 'skipped' | 'failed'

const send = async (zone: string, token: string, files: string[]) => {
  const response = await fetch(
    `${API}/${encodeURIComponent(zone)}/purge_cache`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ files }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }
  )
  const body = (await response.json().catch(() => null)) as {
    success?: boolean
  } | null
  if (!response.ok || !body?.success) {
    throw new Error(`Cloudflare purge refused (${response.status})`)
  }
}

/**
 * @returns `skipped` without both variables, `failed` when Cloudflare did not
 * accept every call. Never throws, never logs the token.
 */
export const purgeUrls = async (urls: string[]): Promise<PurgeResult> => {
  const zone = env.CLOUDFLARE_ZONE_ID
  const token = env.CLOUDFLARE_PURGE_TOKEN
  if (!zone || !token) return 'skipped'
  try {
    for (let at = 0; at < urls.length; at += MAX_FILES) {
      await send(zone, token, urls.slice(at, at + MAX_FILES))
    }
    return 'purged'
  } catch (error) {
    const reason = error instanceof Error ? error.message : 'unknown'
    logger.warn({ reason, urls }, 'Edge cache not purged')
    return 'failed'
  }
}
