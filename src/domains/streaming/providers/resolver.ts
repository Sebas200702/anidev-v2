/**
 * Provider strategy map for resolving the cached source `src` into an upstream URL.
 *
 * @module domains/streaming/providers/resolver
 * @remarks
 * Keeps `/api/stream` decoupled from any single upstream scraper. Miruro
 * providers (`sun`, `bee`, `hop`, `knob`, `miruro*`) store XOR-sealed tokens in
 * the cached source `src` and ride the keeply proxy (`s1` -> `s2`). Providers
 * that store direct `https://` HLS/MP4 URLs (`direct`, `jkanime`, and the
 * Toko-backed `tatakai`) register `directUrlStrategy` here without touching
 * the Episode API or the React player.
 *
 * Rewritten sub-requests (`parts.blob`) are ALWAYS sealed by this proxy itself
 * and therefore always unseal via {@linkcode resolveSealedUrl}, regardless of
 * the source provider.
 */
import { unseal } from '@streaming/crypto'
import { streamSourceInvalid } from '@streaming/errors'

export interface StreamProviderStrategy {
  /** Strategy identifier for diagnostics and testing. */
  readonly name: string
  /** Whether upstream HLS fetches must route through the keeply proxy (`s1`/`s2`). */
  readonly usesKeeplyProxy: boolean
  /** Resolves the cached source `src` into an absolute `http(s):` upstream URL. */
  resolveSourceUrl(rawSrc: string): string
}

const assertHttpUrl = (candidate: string, reason: string): string => {
  let parsed: URL
  try {
    parsed = new URL(candidate)
  } catch {
    throw streamSourceInvalid({ reason })
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw streamSourceInvalid({ reason })
  }
  return candidate
}

/**
 * Unseals a proxy-sealed or Miruro-sealed token into an absolute http(s) URL.
 *
 * @throws {DomainError} `STREAM_SOURCE_INVALID` on corrupt token or non-http(s) URL
 */
export const resolveSealedUrl = (sealedToken: string): string => {
  let candidate: string
  try {
    candidate = unseal(sealedToken)
  } catch {
    throw streamSourceInvalid({ reason: 'unsealable-source-token' })
  }
  return assertHttpUrl(candidate, 'unsealable-source-token')
}

/**
 * Validates a direct `http(s)://` upstream URL (for non-sealed providers).
 *
 * @throws {DomainError} `STREAM_SOURCE_INVALID` on invalid or non-http(s) URL
 */
export const resolveDirectUrl = (rawUrl: string): string =>
  assertHttpUrl(rawUrl, 'invalid-direct-source-url')

const miruroSealedStrategy: StreamProviderStrategy = {
  name: 'miruro-sealed',
  usesKeeplyProxy: true,
  resolveSourceUrl: resolveSealedUrl,
}

const directUrlStrategy: StreamProviderStrategy = {
  name: 'direct-url',
  usesKeeplyProxy: false,
  resolveSourceUrl: resolveDirectUrl,
}

/**
 * Known provider -> strategy map. Add new providers here without modifying the
 * Episode API or the player.
 */
const PROVIDER_STRATEGIES: Readonly<Record<string, StreamProviderStrategy>> = {
  sun: miruroSealedStrategy,
  bee: miruroSealedStrategy,
  hop: miruroSealedStrategy,
  knob: miruroSealedStrategy,
  miruro: miruroSealedStrategy,
  direct: directUrlStrategy,
  jkanime: directUrlStrategy,
  tatakai: directUrlStrategy,
}

/**
 * Selects the upstream resolution strategy for a cached source provider.
 *
 * @remarks Defaults to `miruro-sealed` when `provider` is omitted (legacy row
 * shape), and falls back to `direct-url` for unknown providers whose `src` is
 * already an `http(s)://` URL.
 */
export const resolveProviderStrategy = (
  provider: string | undefined,
  rawSrc?: string
): StreamProviderStrategy => {
  if (!provider) return miruroSealedStrategy
  const normalized = provider.trim().toLowerCase()
  const exact = PROVIDER_STRATEGIES[normalized]
  if (exact) return exact
  if (normalized.startsWith('miruro')) return miruroSealedStrategy
  if (rawSrc && /^https?:\/\//i.test(rawSrc)) return directUrlStrategy
  return miruroSealedStrategy
}
