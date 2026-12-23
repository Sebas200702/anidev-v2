/**
 * Serves the files of `dist/client` (hashed assets, `public/` files).
 *
 * @module server/static-files
 * @remarks
 * Mirrors what `@astrojs/node` standalone did through `send`: `_astro/*` is
 * `public, max-age=31536000, immutable`, everything else `public, max-age=0`
 * with a weak `ETag` and `Last-Modified`; dotfiles (except `/.well-known/`),
 * directories and anything outside the client folder fall through to Astro.
 */
import { stat } from 'node:fs/promises'
import { join, posix, sep } from 'node:path'

const YEAR_SECONDS = 31_536_000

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

    const isAsset = posix.normalize(pathname).startsWith(`/${assetsDir}/`)
    const etag = `W/"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`
    const headers = new Headers({
      'Accept-Ranges': 'bytes',
      'Cache-Control': isAsset
        ? `public, max-age=${YEAR_SECONDS}, immutable`
        : 'public, max-age=0',
      'Last-Modified': info.mtime.toUTCString(),
      ETag: etag,
    })
    if (isNotModified(request.headers, etag, info.mtimeMs)) {
      return new Response(null, { status: 304, headers })
    }
    return respond(request, path, info.size, headers)
  }
}
