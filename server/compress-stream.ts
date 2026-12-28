/**
 * Compresses the text bodies of `/api/stream`: subtitles, storyboards and HLS
 * playlists.
 *
 * @module server/compress-stream
 * @remarks
 * Cloudflare does not compress `text/vtt` or
 * `application/vnd.apple.mpegurl`, so they are compressed here. A response
 * that leaves the origin with `Content-Encoding` is kept that way by the edge:
 * it asks the origin with `Accept-Encoding: br, gzip` whatever the visitor
 * sent, serves the cached compressed body to clients that accept it and
 * decompresses it for the others. It ignores `Vary` except for
 * `Accept-Encoding`, which is sent for every other cache on the way.
 * `Cache-Control` and the signed URL, and so the cache key, do not change.
 * Segments, keys, mp4, `206` and errors are left as they are.
 *
 * @see https://developers.cloudflare.com/speed/optimization/content/compression/
 * @see https://developers.cloudflare.com/cache/concepts/cache-control/
 */
import { promisify } from 'node:util'
import { brotliCompress, constants, gzip } from 'node:zlib'
import { type Encoding, negotiateEncoding } from './content-encoding'

const MIN_BYTES = 1024
const TEXT_TYPES = /^(text\/vtt|application\/vnd\.apple\.mpegurl)\b/i
/** `seg` and `full` are media bytes, whatever type upstream declared. */
const MEDIA_PATH = /^\/api\/stream\/[^/]+\/[^/]+\/[^/]+\/(seg|full)(\/|$)/

const br = promisify(brotliCompress)
const gz = promisify(gzip)

const encode = (body: Uint8Array, encoding: Encoding): Promise<Buffer> =>
  encoding === 'br'
    ? br(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 4 } })
    : gz(body)

const isCompressible = (request: Request, response: Response) => {
  const { pathname } = new URL(request.url)
  return (
    request.method === 'GET' &&
    !request.headers.has('range') &&
    response.status === 200 &&
    !response.headers.has('content-encoding') &&
    TEXT_TYPES.test(response.headers.get('content-type') ?? '') &&
    pathname.startsWith('/api/stream/') &&
    !MEDIA_PATH.test(pathname)
  )
}

/**
 * The response to send for `request`.
 *
 * @returns `response` itself unless it is a complete stream text body
 */
export const compressStreamText = async (
  request: Request,
  response: Response
): Promise<Response> => {
  if (!isCompressible(request, response)) return response
  const headers = new Headers(response.headers)
  headers.append('Vary', 'Accept-Encoding')
  const plain = new Uint8Array(await response.arrayBuffer())
  const encoding = negotiateEncoding(request.headers.get('accept-encoding'))
  const isWorthIt = encoding && plain.length > MIN_BYTES
  const body = isWorthIt ? new Uint8Array(await encode(plain, encoding)) : plain
  if (isWorthIt) headers.set('Content-Encoding', encoding)
  headers.set('Content-Length', String(body.length))
  return new Response(body, { status: 200, headers })
}
