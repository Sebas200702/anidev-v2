/** Pure helpers for the compressing reverse proxy (Cloudflare-like). */

export type Encoding = 'br' | 'gzip'

const COMPRESSIBLE =
  /^(text\/|application\/(javascript|json|xml|x-javascript|manifest\+json|ld\+json)|image\/svg\+xml)/i

/** Picks the best accepted encoding, honouring `q=0`. */
export function pickEncoding(acceptEncoding: string | null): Encoding | null {
  if (!acceptEncoding) return null
  const accepted = new Set<string>()
  for (const part of acceptEncoding.split(',')) {
    const [name, ...params] = part.trim().toLowerCase().split(';')
    const q = params.find((p) => p.trim().startsWith('q='))
    if (q && Number.parseFloat(q.trim().slice(2)) === 0) continue
    accepted.add(name.trim())
  }
  if (accepted.has('br')) return 'br'
  if (accepted.has('gzip')) return 'gzip'
  return null
}

export function isCompressible(contentType: string | null): boolean {
  return contentType ? COMPRESSIBLE.test(contentType) : false
}

/** Rewrites an origin-absolute redirect so it stays on the proxy. */
export function rewriteLocation(
  location: string,
  origin: string,
  proxy: string
): string {
  return location.startsWith(origin)
    ? proxy + location.slice(origin.length)
    : location
}

/** Headers for a compressed response (length dropped, encoding + vary set). */
export function transformHeaders(src: Headers, encoding: Encoding): Headers {
  const out = new Headers()
  for (const [key, value] of src) {
    if (key === 'set-cookie' || key === 'content-length') continue
    out.set(key, value)
  }
  for (const cookie of src.getSetCookie()) out.append('set-cookie', cookie)
  out.set('content-encoding', encoding)
  const vary = out.get('vary')
  out.set('vary', vary ? `${vary}, accept-encoding` : 'accept-encoding')
  return out
}
