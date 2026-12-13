/**
 * Egress-proxy pool for throttled manga page images.
 *
 * @module domains/manga/services/manga-image/proxy-pool
 * @remarks
 * Reads the same `proxies.json` the scraper uses (a JSON array of
 * `ip:port` strings) from `MANGA_IMAGE_PROXIES_FILE`, applies the shared
 * `MANGA_IMAGE_PROXY_USER` / `MANGA_IMAGE_PROXY_PASS` and hands out a random
 * proxy per attempt. A proxy that fails is set aside for a minute, so retries
 * rotate across the pool instead of hitting a dead or throttled exit again.
 * Without the file the pool is empty and every fetch stays direct.
 */
import { readFile } from 'node:fs/promises'
import { env } from '@config/env'
import { logger } from '@utils/logger-util'
import { MANGA_IMAGE_PROXY_COOLDOWN_MS } from './constants'

let loaded: Promise<string[]> | undefined
const coolingUntil = new Map<string, number>()

const toProxyUrl = (entry: string): string | undefined => {
  try {
    const url = new URL(entry.includes('://') ? entry : `http://${entry}`)
    if (!url.hostname || !url.port) return undefined
    if (!url.username && env.MANGA_IMAGE_PROXY_USER) {
      url.username = env.MANGA_IMAGE_PROXY_USER
      url.password = env.MANGA_IMAGE_PROXY_PASS ?? ''
    }
    return url.toString().replace(/\/$/, '')
  } catch {
    return undefined
  }
}

const loadProxies = async (): Promise<string[]> => {
  const file = env.MANGA_IMAGE_PROXIES_FILE
  if (!file) return []
  try {
    const parsed: unknown = JSON.parse(await readFile(file, 'utf8'))
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((entry): entry is string => typeof entry === 'string')
      .map(toProxyUrl)
      .filter((url): url is string => url !== undefined)
  } catch (error) {
    logger.warn({ error, file }, 'Manga image proxies file unreadable')
    return []
  }
}

/** Returns a random proxy that is not cooling down, or `undefined`. */
export const pickProxy = async (): Promise<string | undefined> => {
  loaded ??= loadProxies()
  const now = Date.now()
  const ready = (await loaded).filter(
    (url) => (coolingUntil.get(url) ?? 0) <= now
  )
  return ready[Math.floor(Math.random() * ready.length)]
}

/** Sets a failing proxy aside for {@link MANGA_IMAGE_PROXY_COOLDOWN_MS}. */
export const penalizeProxy = (url: string): void => {
  coolingUntil.set(url, Date.now() + MANGA_IMAGE_PROXY_COOLDOWN_MS)
}

/** Forgets the loaded file and cooldowns (tests). */
export const resetProxyPool = (): void => {
  loaded = undefined
  coolingUntil.clear()
}
