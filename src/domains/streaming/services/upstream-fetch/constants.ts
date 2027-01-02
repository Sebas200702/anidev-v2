/**
 * Tunables of the pinned upstream transport.
 *
 * @module domains/streaming/services/upstream-fetch/constants
 */

/** Per-address TCP/TLS connect budget before the next address is tried. */
export const CONNECT_ATTEMPT_TIMEOUT_MS = 2000

/** How long a host's last-good address family is trusted. */
export const CONNECT_FAMILY_TTL_MS = 5 * 60 * 1000

/** Cap on remembered hosts, so the map cannot grow without bound. */
export const CONNECT_FAMILY_MEMORY_MAX = 500

/** How long a validated public DNS answer is reused before re-resolving. */
export const DNS_CACHE_TTL_MS = 60_000

/** Cap on cached DNS host entries, oldest evicted first. */
export const DNS_CACHE_MAX = 500

/** How long a failing keeply mirror is skipped after the sibling succeeds. */
export const KEEPLY_MIRROR_COOLDOWN_MS = 60_000
