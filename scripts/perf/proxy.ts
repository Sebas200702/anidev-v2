/** Compressing reverse proxy: mimics Cloudflare's Brotli for local runs. */
import { createServer, type IncomingHttpHeaders } from 'node:http'
import { Readable } from 'node:stream'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'
import {
  type Encoding,
  isCompressible,
  pickEncoding,
  rewriteLocation,
  transformHeaders,
} from './encoding'
import { buildUpstreamUrl, parseProxyOrigin } from './validate'

/** Writes a fetch `Headers` onto a node response (set-cookie kept as list). */
function setHeaders(
  res: import('node:http').ServerResponse,
  headers: Headers
): void {
  for (const [key, value] of headers) {
    if (key !== 'set-cookie') res.setHeader(key, value)
  }
  const cookies = headers.getSetCookie()
  if (cookies.length) res.setHeader('set-cookie', cookies)
}

/** Copies request headers, dropping hop-specific ones (encoding, host). */
function forwardHeaders(source: IncomingHttpHeaders): Headers {
  const headers = new Headers()
  for (const [k, v] of Object.entries(source)) {
    if (k === 'accept-encoding' || k === 'host' || v === undefined) continue
    headers.set(k, Array.isArray(v) ? v.join(', ') : v)
  }
  return headers
}

/** Whether the upstream response should be compressed by the proxy. */
function shouldCompress(
  method: string | undefined,
  upstream: Response,
  encoding: Encoding | null
): encoding is Encoding {
  if (!encoding || !upstream.body || method === 'HEAD') return false
  if (upstream.headers.has('content-encoding')) return false
  if (!isCompressible(upstream.headers.get('content-type'))) return false
  return upstream.status !== 204 && upstream.status !== 304
}

function compressBody(raw: Buffer, encoding: Encoding): Buffer {
  return encoding === 'br'
    ? brotliCompressSync(raw, {
        params: { [constants.BROTLI_PARAM_QUALITY]: 5 },
      })
    : gzipSync(raw, { level: 6 })
}

export function startProxy(rawOrigin: string, port: number) {
  const origin = parseProxyOrigin(rawOrigin)
  const proxyUrl = `http://127.0.0.1:${port}`
  const server = createServer(async (req, res) => {
    try {
      const headers = forwardHeaders(req.headers)
      const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
      const upstream = await fetch(buildUpstreamUrl(origin, req.url ?? '/'), {
        method: req.method,
        headers,
        body: hasBody ? (Readable.toWeb(req) as ReadableStream) : undefined,
        redirect: 'manual',
        ...(hasBody ? { duplex: 'half' } : {}),
      } as RequestInit)
      const out = new Headers(upstream.headers)
      const location = out.get('location')
      if (location) {
        out.set('location', rewriteLocation(location, origin, proxyUrl))
      }
      const encoding = pickEncoding(
        (req.headers['accept-encoding'] as string | undefined) ?? null
      )
      const compress = shouldCompress(req.method, upstream, encoding)
      if (!compress) {
        res.statusCode = upstream.status
        setHeaders(res, out)
        if (!upstream.body) return res.end()
        Readable.fromWeb(upstream.body as never).pipe(res)
        return
      }
      const raw = Buffer.from(await upstream.arrayBuffer())
      const body = compressBody(raw, encoding)
      res.statusCode = upstream.status
      setHeaders(res, transformHeaders(out, encoding))
      res.end(body)
    } catch (error) {
      res.statusCode = error instanceof TypeError ? 502 : 400
      res.end(res.statusCode === 400 ? 'Bad request' : 'Bad gateway')
    }
  })
  server.listen(port, '127.0.0.1')
  return { stop: () => server.close() }
}
