/**
 * Finds the build-time `.br` / `.gz` sibling of a static file.
 *
 * @module server/precompressed
 * @remarks Written by `scripts/client-build/precompress.ts`. The edge keeps
 * the origin's encoding, so visitors get brotli 11 at no CPU cost per request.
 */
import { stat } from 'node:fs/promises'
import { type Encoding, negotiateEncoding } from './content-encoding'

const EXTENSIONS: Record<Encoding, string> = { br: '.br', gzip: '.gz' }
const TEXT_FILE = /\.(js|mjs|css|svg|json|webmanifest|txt|xml)$/

const exists = (path: string) =>
  stat(path).then(
    (info) => info.isFile(),
    () => false
  )

/**
 * @returns `isNegotiated` when the file has any encoded sibling (every answer
 * then needs `Vary`), and the `variant` to send to this request, if one.
 * A `Range` request always gets the plain file.
 */
export const findPrecompressed = async (request: Request, path: string) => {
  if (!TEXT_FILE.test(path)) return { isNegotiated: false }
  const accepted = negotiateEncoding(request.headers.get('accept-encoding'))
  const hasBr = await exists(`${path}.br`)
  const isNegotiated = hasBr || (await exists(`${path}.gz`))
  if (!accepted || request.headers.has('range')) return { isNegotiated }
  const file = `${path}${EXTENSIONS[accepted]}`
  const variant = (await exists(file))
    ? { path: file, encoding: accepted }
    : undefined
  return { isNegotiated, variant }
}
