/**
 * Serves the files of `dist/client` (hashed assets, `public/` files).
 *
 * @module server/static-files
 * @remarks
 * Mirrors what `@astrojs/node` standalone did through `send`: a weak `ETag`
 * and `Last-Modified`; dotfiles (except `/.well-known/`), directories and
 * anything outside the client folder fall through to Astro. `Cache-Control`
 * comes from `./static-cache`, encoded siblings from `./precompressed`.
 */
import { stat } from 'node:fs/promises'
import { join, posix, sep } from 'node:path'
import { findPrecompressed } from './precompressed'
import { staticCacheControl } from './static-cache'

/** `send` wrote `type; charset=x`; Bun writes `type;charset=x`. */
const contentType = (file: Blob) => file.type.replace(';charset=', '; charset=')

/** Resolves a request path to a file inside `root`, or `undefined`. */
const resolveFile = (root: string, pathname: string): string | undefined => {
  let decoded: string
  try {
    decoded = decodeURIComponent(pathname)
  } catch {
    return undefined
  }
  const clean = posix.normalize(decoded.replaceAll('\\', '/'))
  const isWellKnown = clean.startsWith('/.well-known/')
  if (!isWellKnown && clean.split('/').some((part) => part.startsWith('.'))) {
    return undefined
  }
  const file = join(root, clean)
  return file.startsWith(root + sep) ? file : undefined
}

/** Whether the conditional headers say the client copy is current. */
const isNotModified = (headers: Headers, etag: string, mtimeMs: number) => {
  const sent = headers.get('if-none-match')
  if (sent)
    return sent.split(',').some((tag) => [etag, '*'].includes(tag.trim()))
  const since = headers.get('if-modified-since')
  return (
    Boolean(since) &&
    Date.parse(since as string) >= Math.floor(mtimeMs / 1000) * 1000
  )
}

/** Parses a single `bytes=a-b` range; `null` when it cannot be satisfied. */
const parseRange = (header: string, size: number) => {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim())
  if (!match) return undefined
  const [, from, to] = match
  const start = from ? Number(from) : size - Number(to)
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1
  if (!(from || to) || start < 0 || start > end || start >= size) return null
  return { start, end }
}

/** Body and status of the file, honoring a `Range` header. */
const respond = (
  request: Request,
  path: string,
  size: number,
  headers: Headers
) => {
  const file = Bun.file(path)
  headers.set('Content-Type', contentType(file))
  const rangeHeader = request.headers.get('range')
  const range = rangeHeader ? parseRange(rangeHeader, size) : undefined
  if (range === null) {
    headers.set('Content-Range', `bytes */${size}`)
    return new Response(null, { status: 416, headers })
  }
  if (!range) return new Response(file, { headers })
  headers.set('Content-Range', `bytes ${range.start}-${range.end}/${size}`)
  return new Response(file.slice(range.start, range.end + 1), {
    status: 206,
    headers,
  })
}

interface FileHeaders {
  cacheControl: string
  mtime: Date
  etag: string
  isNegotiated: boolean
  isPlain: boolean
}

/** Headers shared by every answer for one file, `304` included. */
const fileHeaders = (file: FileHeaders) => {
  const headers = new Headers({
    'Cache-Control': file.cacheControl,
    'Last-Modified': file.mtime.toUTCString(),
    ETag: file.etag,
  })
  if (file.isNegotiated) headers.set('Vary', 'Accept-Encoding')
  // Ranges address the plain bytes, so an encoded answer offers none.
  if (file.isPlain) headers.set('Accept-Ranges', 'bytes')
  return headers
}

/**
 * Builds the static file handler.
 *
 * @param root - Absolute path of the client folder
 * @param assetsDir - Folder of the hashed assets (`_astro`)
 * @returns A handler that answers `undefined` when no file matches
 */
export const createStaticHandler = (root: string, assetsDir = '_astro') => {
  const base = join(root)
  return async (request: Request): Promise<Response | undefined> => {
    if (request.method !== 'GET' && request.method !== 'HEAD') return undefined
    const { pathname } = new URL(request.url)
    const path = resolveFile(base, pathname)
    if (!path) return undefined
    const info = await stat(path).catch(() => undefined)
    if (!info?.isFile()) return undefined

    const { isNegotiated, variant } = await findPrecompressed(request, path)
    const tag = `${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}`
    const suffix = variant ? `-${variant.encoding}` : ''
    const etag = `W/"${tag}${suffix}"`
    const headers = fileHeaders({
      cacheControl: staticCacheControl(posix.normalize(pathname), assetsDir),
      mtime: info.mtime,
      etag,
      isNegotiated,
      isPlain: !variant,
    })
    if (isNotModified(request.headers, etag, info.mtimeMs)) {
      return new Response(null, { status: 304, headers })
    }
    if (!variant) return respond(request, path, info.size, headers)
    headers.set('Content-Type', contentType(Bun.file(path)))
    headers.set('Content-Encoding', variant.encoding)
    return new Response(Bun.file(variant.path), { headers })
  }
}
