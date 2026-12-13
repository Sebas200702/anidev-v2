/**
 * Address ordering and last-good family memory for the pinned transport.
 *
 * @module domains/streaming/services/upstream-fetch/connect-order
 * @remarks
 * Node's happy-eyeballs gives each address 250 ms by default, which fails
 * under parallel load on hosts with AAAA records but no IPv6 route. The
 * transport tries validated addresses one at a time instead, IPv4 first
 * unless IPv6 recently worked for that host.
 */
import { CONNECT_FAMILY_TTL_MS, CONNECT_FAMILY_MEMORY_MAX } from './constants'

export interface ResolvedAddress {
  address: string
  family: number
}

const lastGoodFamily = new Map<string, { family: number; expiresAt: number }>()

/** Remembers which address family connected for `hostname`. */
export const rememberFamily = (hostname: string, family: number): void => {
  if (lastGoodFamily.size >= CONNECT_FAMILY_MEMORY_MAX) {
    const oldest = lastGoodFamily.keys().next().value
    if (oldest !== undefined) lastGoodFamily.delete(oldest)
  }
  lastGoodFamily.delete(hostname)
  lastGoodFamily.set(hostname, {
    family,
    expiresAt: Date.now() + CONNECT_FAMILY_TTL_MS,
  })
}

/** Family to try first: the remembered one while fresh, else IPv4. */
export const preferredFamily = (hostname: string): number => {
  const entry = lastGoodFamily.get(hostname)
  if (!entry || entry.expiresAt < Date.now()) return 4
  return entry.family
}

/** Stable sort that puts the preferred family first. */
export const orderAddresses = (
  hostname: string,
  addresses: ResolvedAddress[]
): ResolvedAddress[] => {
  const first = preferredFamily(hostname)
  return [
    ...addresses.filter(({ family }) => family === first),
    ...addresses.filter(({ family }) => family !== first),
  ]
}

/** Test hook: forgets every remembered family. */
export const resetFamilyMemory = (): void => lastGoodFamily.clear()
