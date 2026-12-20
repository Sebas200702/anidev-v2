/**
 * Dev-only: indexed scene hashes of one episode (S28 phase 1 lab).
 *
 * @module pages/api/lab/scene-hash
 *
 * **Route:** `GET /api/lab/scene-hash?malId=<n>&episode=<n>`
 *
 * Answers `404` outside `import.meta.env.DEV` so it never ships. Not cached.
 */
import type { APIRoute } from 'astro'
import { sceneFrameLabRepository } from '@search/repositories/scene-frame'
import { withErrorHandling } from '@http/with-error-handling'

const notFound = () => new Response(null, { status: 404 })

/** Returns `{ data: { frames: [{ ptsMs, phash, dhash }] } }` (hex hashes). */
export const GET: APIRoute = (context) => {
  if (!import.meta.env.DEV) return notFound()
  const malId = Number(context.url.searchParams.get('malId'))
  const episode = Number(context.url.searchParams.get('episode'))
  if (!Number.isInteger(malId) || !Number.isInteger(episode)) {
    return new Response(null, { status: 400 })
  }
  return withErrorHandling(async () => ({
    data: {
      frames: await sceneFrameLabRepository.listEpisodeHashes(malId, episode),
    },
    status: 200,
    headers: new Headers({ 'Cache-Control': 'no-store' }),
  }))(context)
}
