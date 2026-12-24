/**
 * Music files kept by the CDN, and only by it.
 *
 * @module domains/media/services/music-edge/service
 * @remarks
 * The CDN drops the `Range` of a file it may keep, so a file has two paths:
 * - `/media/music/:id/video` is never kept. It answers the ranges a browser
 *   needs (these videos have their index at the end).
 * - `/media/music/:id/video/file` answers the whole file, which the CDN keeps
 *   and cuts into ranges by itself.
 *
 * The first play uses the first path while the server has the CDN fetch the
 * second one; once it is there, later plays are sent to it.
 */
import { edgeWarmService } from '@streaming/services/edge-warm'

/** Not `/full`: the CDN still holds copies without a length under it. */
const FULL_SUFFIX = '/file'
const FULL_PATH = /^\/?music\/\d+\/(?:audio|video)\/file$/
const WINDOW_SECONDS = 7 * 86_400

/** Header of a request that only wants the file to get ready. */
export const WARM_HEADER = 'x-music-warm'

/** Removes the `/file` of a music path. */
export const splitFullPath = (path: string) => {
  const isFull = FULL_PATH.test(path)
  return { isFull, path: isFull ? path.slice(0, -FULL_SUFFIX.length) : path }
}

const toCopy = (requestUrl: string) => {
  const { pathname, search } = new URL(requestUrl)
  const path = `${pathname}${FULL_SUFFIX}${search}`
  const window = Math.ceil(Date.now() / 1000 / WINDOW_SECONDS) + 1
  return {
    sourceId: `music-file:${pathname}${search}`,
    expiry: String(window * WINDOW_SECONDS),
    path,
  }
}

/** The request came through the CDN: elsewhere there is nothing to fill. */
const isBehindEdge = (request: Request) => request.headers.has('cf-ray')

/**
 * Path of the copy the CDN holds, or `undefined` after asking it to get one.
 *
 * @param request - Request for a music file, on its first path
 */
export const findEdgeCopy = async (
  request: Request
): Promise<string | undefined> => {
  if (!isBehindEdge(request)) return undefined
  const copy = toCopy(request.url)
  if (await edgeWarmService.isWarm(copy.sourceId, copy.expiry)) return copy.path
  edgeWarmService.startWarm(copy)
  return undefined
}
