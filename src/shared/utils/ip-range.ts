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

const isPrivateIPv4 = (ip: string): boolean => {
  const parts = ip.split('.').map(Number)
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part)))
    return true

  const [a, b, c] = parts

  if (a === 0 || a === 10 || a === 127) return true
  if (a === 169 && b === 254) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true
  if (a === 198 && (b === 18 || b === 19)) return true // 198.18.0.0/15 benchmarking
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true // IETF + TEST-NET-1
  if (a === 198 && b === 51 && c === 100) return true // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true // TEST-NET-3
  if (a >= 224) return true
  return false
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

const isPrivateIPv6 = (ip: string): boolean => {
  const groups = toGroups(ip.toLowerCase())
  if (!groups) return true
  const [g0, g1, g2, g3, g4, g5, g6, g7] = groups

  const leadingZeros = g0 === 0 && g1 === 0 && g2 === 0 && g3 === 0 && g4 === 0
  // ::, ::1 and the deprecated IPv4-compatible ::/96
  if (leadingZeros && g5 === 0) return true
  // ::ffff:0:0/96 — IPv4-mapped
  if (leadingZeros && g5 === 0xffff) {
    return isPrivateIPv4(embeddedIPv4(g6, g7))
  }
  // 64:ff9b::/96 — NAT64 can reach internal IPv4 hosts
  if (g0 === 0x64 && g1 === 0xff9b && g2 === 0 && g3 === 0 && g4 === 0) {
    return true
  }
  // ::ffff:0:a.b.c.d — IPv4-translated (SIIT)
  if (
    g0 === 0 &&
    g1 === 0 &&
    g2 === 0 &&
    g3 === 0 &&
    g4 === 0xffff &&
    g5 === 0
  ) {
    return isPrivateIPv4(embeddedIPv4(g6, g7))
  }
  // 64:ff9b:1::/48 — local-use NAT64
  if (g0 === 0x64 && g1 === 0xff9b && g2 === 1) return true
  // 2001::/32 Teredo and 2001:db8::/32 documentation
  if (g0 === 0x2001 && (g1 === 0 || g1 === 0xdb8)) return true
  // fec0::/10 — deprecated site-local
  if ((g0 & 0xffc0) === 0xfec0) return true
  // 2002::/16 — 6to4 carries an IPv4 address
  if (g0 === 0x2002) return isPrivateIPv4(embeddedIPv4(g1, g2))
  if ((g0 & 0xffc0) === 0xfe80) return true // fe80::/10 link-local
  if ((g0 & 0xfe00) === 0xfc00) return true // fc00::/7 unique local
  if ((g0 & 0xff00) === 0xff00) return true // ff00::/8 multicast
  return false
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
