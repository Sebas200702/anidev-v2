/**
 * Adaptive direct fetch for hosts without a measured header entry: learned
 * referer/origin profiles and a cooldown for hosts that reject every profile.
 *
 * @module domains/streaming/services/upstream-fetch/adaptive-fetch
 */
import {
  UPSTREAM_LEARNED_PROFILE_MAX,
  UPSTREAM_LEARNED_PROFILE_TTL_MS,
  UPSTREAM_REFERER_CANDIDATES,
} from '@streaming/constants'
import type {
  UpstreamHeaders,
  UpstreamTarget,
} from '@streaming/types/streaming-types'
import { directFetch } from './direct-fetch'

/** Referer/Origin pair a host accepted, remembered after a 403 recovery. */
const learnedProfiles = new Map<
  string,
  { headers: UpstreamHeaders; learnedAt: number }
>()

const learnedProfileFor = (host: string): UpstreamHeaders | undefined => {
  const entry = learnedProfiles.get(host)
  if (!entry) return undefined
  if (Date.now() - entry.learnedAt > UPSTREAM_LEARNED_PROFILE_TTL_MS) {
    learnedProfiles.delete(host)
    return undefined
  }
  return entry.headers
}

const rememberProfile = (host: string, headers: UpstreamHeaders): void => {
  learnedProfiles.delete(host)
  learnedProfiles.set(host, { headers, learnedAt: Date.now() })
  while (learnedProfiles.size > UPSTREAM_LEARNED_PROFILE_MAX) {
    const oldest = learnedProfiles.keys().next().value
    if (oldest === undefined) break
    learnedProfiles.delete(oldest)
  }
}

/** Hosts that rejected every profile, skipped by the ladder for a while. */
const deniedUntil = new Map<string, number>()
const DENIED_COOLDOWN_MS = 60_000

const isCoolingDown = (host: string): boolean => {
  const until = deniedUntil.get(host)
  if (until === undefined) return false
  if (Date.now() < until) return true
  deniedUntil.delete(host)
  return false
}

const rememberDenied = (host: string): void => {
  deniedUntil.delete(host)
  deniedUntil.set(host, Date.now() + DENIED_COOLDOWN_MS)
  while (deniedUntil.size > UPSTREAM_LEARNED_PROFILE_MAX) {
    const oldest = deniedUntil.keys().next().value
    if (oldest === undefined) break
    deniedUntil.delete(oldest)
  }
}

/** Adds the `Origin` a browser would send for the given `Referer`. */
const withDerivedOrigin = (headers: UpstreamHeaders): UpstreamHeaders => {
  if (!headers.Referer || headers.Origin) return headers
  try {
    return { ...headers, Origin: new URL(headers.Referer).origin }
  } catch {
    return headers
  }
}

const profileFromOrigin = (origin: string): UpstreamHeaders => ({
  Referer: `${origin}/`,
  Origin: origin,
})

/**
 * Direct fetch for a host without a measured entry.
 *
 * @remarks
 * CDN hostnames rotate, so no entry can exist ahead of time. Start with the
 * learned profile (or the row headers plus the derived `Origin`); on a 403 try
 * each trusted referer origin once and remember the one that is accepted. Any
 * other status is returned untouched, and a host that rejects every profile
 * surfaces the last 403 as the typed upstream error.
 */
export const adaptiveDirectFetch = async (
  host: string,
  target: UpstreamTarget
): Promise<Response> => {
  const initial = learnedProfileFor(host) ?? withDerivedOrigin(target.headers)
  let response = await directFetch(
    target.url,
    initial,
    target.range,
    target.signal
  )
  if (
    response.status !== 403 ||
    isCoolingDown(host) ||
    target.signal?.aborted
  ) {
    return response
  }

  for (const origin of UPSTREAM_REFERER_CANDIDATES) {
    if (target.signal?.aborted) return response
    const profile = profileFromOrigin(origin)
    if (profile.Referer === initial.Referer) continue
    await response.body?.cancel().catch(() => {})
    response = await directFetch(
      target.url,
      profile,
      target.range,
      target.signal
    )
    if (response.status !== 403) {
      if (response.ok) rememberProfile(host, profile)
      return response
    }
  }
  learnedProfiles.delete(host)
  rememberDenied(host)
  return response
}
