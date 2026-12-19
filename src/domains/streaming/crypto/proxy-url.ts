/**
 * Keeply proxy URL builder/parser — TS port of the miruro bundle's `nr`/`ar`.
 *
 * @module domains/streaming/crypto/proxy-url
 * @remarks
 * Port of `build_proxy_url` (bundle offset 26040) and `parse_proxy_path`
 * (offset 26293) from `sidecar/app/unseal.py`. The URL shape is
 * `<proxy><sealed-url>[~<sealed-referer>][~][~anon]<suffix>`; the sealed
 * referer is what the keeply proxy forwards upstream, and the validated
 * upstream referers are `https://strm.cx/` and `https://ultracloud.cc/`
 * (measured live 2026-12-08; `https://miruro.tv/` is rejected with a 500).
 * The anidev kind vocabulary (`pl`/`seg`/`vtt`) maps to the bundle suffixes
 * `/pl.m3u8`, `/seg.jpg`, `/sub.vtt`.
 *
 * Serve-time use: the sealed token from the cached source `src` (or a rewritten
 * playlist blob) is unsealed to the resolved upstream URL, then re-sealed into
 * a keeply URL — `https://s1.keeply.top/…` with `https://s2.keeply.top/…`
 * fallback decided at serve time by the upstream-fetch service.
 */
import { PROXY_A_URL, PROXY_B_URL, PROXY_SUFFIXES } from '@streaming/constants'
import { DomainError } from '@shared/errors/app-error'
import { ErrorCodes } from '@shared/errors/codes'
import type { StreamProxyKind } from '@streaming/types/streaming-types'
import { seal, unseal } from './seal'
import type { BuildProxyUrlOptions } from './types'

/** Both mirrors, in fallback order (s1 primary, s2 decided at serve time). */
const PROXY_BASES = [PROXY_A_URL, PROXY_B_URL]

/**
 * Builds a proxy-routed fetch URL for an upstream resource.
 *
 * @param kind - Proxy kind; picks the bundle suffix (`pl`/`seg`/`vtt`)
 * @param url - Absolute upstream URL to seal
 * @param referer - Optional upstream referer, sealed into the URL
 * @param options - Proxy base override and the bundle `rotate` flag
 * @returns The keeply proxy URL, or the input unchanged for `data:`/`blob:` URIs
 * @throws {DomainError} `VALIDATION_ERROR` for an unknown kind (defensive —
 * the kind comes from typed callers)
 */
export const buildProxyUrl = (
  kind: StreamProxyKind,
  url: string,
  referer?: string,
  options: BuildProxyUrlOptions = {}
): string => {
  if (url.startsWith('data:') || url.startsWith('blob:')) return url
  const suffix = PROXY_SUFFIXES[kind]
  if (!suffix) {
    throw new DomainError(
      ErrorCodes.VALIDATION_ERROR,
      `Unknown proxy url kind: ${String(kind)}`
    )
  }
  const proxy = options.proxy ?? PROXY_A_URL
  const parts = [proxy, seal(url)]
  if (referer) {
    parts.push(`~${seal(referer)}`)
  } else if (options.rotate) {
    parts.push('~')
  }
  if (options.rotate) parts.push('~anon')
  parts.push(suffix)
  return parts.join('')
}

/**
 * Unseals a proxy-routed URL back to its upstream target.
 *
 * @remarks Mirrors the bundle's `ar` early returns: input not routed through a
 * known proxy host comes back unchanged (this is how plain provider URLs pass
 * through rewrites untouched), and an unsealable blob comes back unchanged so
 * the caller can degrade instead of hard-failing. Also decodes the URI-encoded
 * plaintext variant the bundle special-cases (`https%3a%2f%2f…`).
 *
 * @param url - Candidate proxy URL
 * @returns The upstream URL, or the input unchanged
 */
export const parseProxyPath = (url: string): string => {
  const prefix = PROXY_BASES.find((base) => url.startsWith(base))
  if (!prefix) return url
  const segment = /^[^~/]+/.exec(url.slice(prefix.length))?.[0]
  if (!segment) return url
  if (/^https?%3a%2f%2f/i.test(segment)) {
    try {
      return decodeURIComponent(segment)
    } catch {
      return url
    }
  }
  try {
    return unseal(segment)
  } catch {
    return url
  }
}
