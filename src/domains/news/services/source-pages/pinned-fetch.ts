/**
 * A request that connects to the very address that was checked, so a name
 * cannot resolve to a private one in between. The host name still goes in the
 * `Host` header and is the one the certificate must carry.
 *
 * @module domains/news/services/source-pages/pinned-fetch
 * @remarks `tls.serverName` is Bun's; elsewhere the certificate does not match
 *   and the request fails.
 */
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

export type PageFetch = (url: string, init: RequestInit) => Promise<Response>

const PRIVATE_V4 =
  /^(0|10|127)\.|^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\.|^192\.(168|0\.[02]|88\.99)\.|^198\.(1[89]|51\.100)\.|^203\.0\.113\.|^(22[4-9]|2[3-5]\d)\./
/** 6to4, Teredo, documentation and ISATAP carry or stand for other ones. */
const EMBEDDED = /^2002:|^2001:(0{0,4}:|db8:)|:0{0,2}5efe:/i

export const isPublicAddress = (address: string): boolean => {
  if (isIP(address) === 4) return !PRIVATE_V4.test(address)
  // IPv6: only global unicast, which leaves out mapped and local ranges.
  return isIP(address) === 6 && /^[23]/.test(address) && !EMBEDDED.test(address)
}

const resolveAll = async (host: string) =>
  (await lookup(host, { all: true })).map(({ address }) => address)

export const pinnedFetch =
  (resolve = resolveAll, send: PageFetch = fetch): PageFetch =>
  async (url, init) => {
    const target = new URL(url)
    const { host, hostname } = target
    const found = await resolve(hostname)
    if (!found.length || !found.every(isPublicAddress)) {
      throw new Error('Refused address')
    }
    const [address] = found
    target.hostname = isIP(address) === 6 ? `[${address}]` : address
    return send(target.toString(), {
      ...init,
      headers: { ...(init.headers as Record<string, string>), Host: host },
      tls: { serverName: hostname },
    } as RequestInit)
  }
