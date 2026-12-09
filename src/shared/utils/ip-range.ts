/**
 * Classifies IP literals as private/reserved.
 *
 * @module shared/utils/ip-range
 * @remarks
 * Used by the SSRF guard. IPv6 is parsed into eight 16-bit groups so every
 * textual form (compressed, expanded, dotted-quad tail, IPv4-mapped in hex)
 * maps to the same verdict.
 */
import { isIP } from 'node:net'

/** Reserved IPv4 blocks, as `[first octet, 2nd, 3rd, 4th, prefix length]`. */
const RESERVED_IPV4_BLOCKS: ReadonlyArray<readonly number[]> = [
  [0, 0, 0, 0, 8], // "this" network
  [10, 0, 0, 0, 8],
  [100, 64, 0, 0, 10], // CGNAT
  [127, 0, 0, 0, 8],
  [169, 254, 0, 0, 16], // link-local + cloud metadata
  [172, 16, 0, 0, 12],
  [192, 0, 0, 0, 24], // IETF protocol assignments
  [192, 0, 2, 0, 24], // TEST-NET-1
  [192, 168, 0, 0, 16],
  [198, 18, 0, 0, 15], // benchmarking
  [198, 51, 100, 0, 24], // TEST-NET-2
  [203, 0, 113, 0, 24], // TEST-NET-3
  [224, 0, 0, 0, 3], // multicast + reserved + broadcast
]

const octetsToInt = ([a, b, c, d]: readonly number[]): number =>
  ((a << 24) | (b << 16) | (c << 8) | d) >>> 0

const ipv4ToInt = (ip: string): number | null => {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part))) {
    return null
  }
  return octetsToInt(parts)
}

const RESERVED_IPV4_RANGES = RESERVED_IPV4_BLOCKS.map((block) => {
  const mask = (0xffffffff << (32 - block[4])) >>> 0
  return { mask, network: (octetsToInt(block) & mask) >>> 0 }
})

const isPrivateIPv4 = (ip: string): boolean => {
  const value = ipv4ToInt(ip)
  if (value === null) return true
  return RESERVED_IPV4_RANGES.some(
    ({ mask, network }) => (value & mask) >>> 0 === network
  )
}

const parseGroups = (part: string): number[] | null => {
  if (part === '') return []
  const groups: number[] = []
  for (const piece of part.split(':')) {
    if (piece.includes('.')) {
      if (isIP(piece) !== 4) return null
      const [a, b, c, d] = piece.split('.').map(Number)
      groups.push(a * 256 + b, c * 256 + d)
      continue
    }
    if (!/^[0-9a-f]{1,4}$/.test(piece)) return null
    groups.push(Number.parseInt(piece, 16))
  }
  return groups
}

/** Expands any IPv6 literal into its eight 16-bit groups, or `null`. */
const toGroups = (ip: string): number[] | null => {
  const halves = ip.split('::')
  if (halves.length > 2) return null
  const head = parseGroups(halves[0])
  const tail = halves.length === 2 ? parseGroups(halves[1]) : []
  if (!head || !tail) return null
  if (halves.length === 1) return head.length === 8 ? head : null
  const missing = 8 - head.length - tail.length
  if (missing < 1) return null
  return [...head, ...new Array<number>(missing).fill(0), ...tail]
}

const embeddedIPv4 = (high: number, low: number): string =>
  `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`

const allZero = (groups: number[], count: number): boolean =>
  groups.slice(0, count).every((group) => group === 0)

/** The IPv4 address an IPv6 literal embeds (mapped, SIIT or 6to4), if any. */
const embeddedIPv4Of = (g: number[]): string | null => {
  // ::ffff:0:0/96 — IPv4-mapped
  if (allZero(g, 5) && g[5] === 0xffff) return embeddedIPv4(g[6], g[7])
  // ::ffff:0:a.b.c.d — IPv4-translated (SIIT)
  if (allZero(g, 4) && g[4] === 0xffff && g[5] === 0) {
    return embeddedIPv4(g[6], g[7])
  }
  // 2002::/16 — 6to4 carries an IPv4 address
  if (g[0] === 0x2002) return embeddedIPv4(g[1], g[2])
  return null
}

/** IPv6 ranges that are private or reserved on their own. */
const RESERVED_IPV6_RULES: ReadonlyArray<(g: number[]) => boolean> = [
  // ::, ::1 and the deprecated IPv4-compatible ::/96
  (g) => allZero(g, 6),
  // 64:ff9b::/96 — NAT64 can reach internal IPv4 hosts
  (g) => g[0] === 0x64 && g[1] === 0xff9b && allZero(g.slice(2), 3),
  // 64:ff9b:1::/48 — local-use NAT64
  (g) => g[0] === 0x64 && g[1] === 0xff9b && g[2] === 1,
  // 2001::/32 Teredo and 2001:db8::/32 documentation
  (g) => g[0] === 0x2001 && (g[1] === 0 || g[1] === 0xdb8),
  (g) => (g[0] & 0xffc0) === 0xfe80, // fe80::/10 link-local
  (g) => (g[0] & 0xffc0) === 0xfec0, // fec0::/10 deprecated site-local
  (g) => (g[0] & 0xfe00) === 0xfc00, // fc00::/7 unique local
  (g) => (g[0] & 0xff00) === 0xff00, // ff00::/8 multicast
]

const isPrivateIPv6 = (ip: string): boolean => {
  const groups = toGroups(ip.toLowerCase())
  if (!groups) return true
  const embedded = embeddedIPv4Of(groups)
  if (embedded !== null) return isPrivateIPv4(embedded)
  return RESERVED_IPV6_RULES.some((rule) => rule(groups))
}

/**
 * Tells whether an IP literal is loopback, private, link-local or reserved.
 *
 * @param ip - IPv4 or IPv6 literal (no brackets)
 * @returns `true` when the address must not be fetched; unparseable input too
 */
export const isPrivateAddress = (ip: string): boolean => {
  const version = isIP(ip)
  if (version === 4) return isPrivateIPv4(ip)
  if (version === 6) return isPrivateIPv6(ip)
  return true
}
