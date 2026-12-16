/**
 * Resolves playable, signed video URLs of an episode through the local app.
 *
 * @module scripts/scene-index/resolve-source
 *
 * @remarks
 * `GET /api/anime/:malId/episodes/:number/playback` lists signed `/api/stream`
 * URLs but never triggers a provider refresh, so an empty answer is followed
 * by `GET /api/anime/:malId/episodes/:number?refresh=1` and a short poll.
 * Needs the dev server with `PROVIDER_SERVICE_URL`, `REDIS_URL` and
 * `STREAM_SIGNING_SECRET` set (see the usage block of `run.ts`).
 */
import { APP_URL, SHARD } from './config'
import { pickVariant } from './playlist'
import type { PlayableSource } from './types'

interface ApiSource {
  provider: string
  format: string
  url: string
  subtitleType: 'softsub' | 'hardsub' | 'none'
  priority: number
}

interface Playback {
  sub: ApiSource[]
  pending: boolean
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const MIN_GAP_MS = 1100 * SHARD.n // app API bucket: 60 req/min per IP, shared by all shards
let nextSlot = 0
const paced = async (): Promise<void> => {
  const at = Math.max(Date.now(), nextSlot)
  nextSlot = at + MIN_GAP_MS
  await sleep(at - Date.now())
}

const getJson = async <T>(path: string, timeoutMs = 60_000): Promise<T> => {
  for (let attempt = 0; ; attempt++) {
    await paced()
    const res = await fetch(`${APP_URL}${path}`, {
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (res.status === 429 && attempt < 6) {
      await sleep((Number(res.headers.get('retry-after')) || 20) * 1000)
      continue
    }
    if (!res.ok) throw new Error(`${path} -> ${res.status}`)
    return (await res.json()) as T
  }
}

const playback = async (malId: number, ep: number): Promise<Playback> => {
  const body = await getJson<{
    data: { playback: Playback; pending: boolean }
  }>(`/api/anime/${malId}/episodes/${ep}/playback`)
  return { sub: body.data.playback.sub, pending: body.data.pending }
}

/** HLS and mp4 sources: clean (softsub or none) first, HLS before mp4, then priority. */
export const usable = (sources: ApiSource[]): ApiSource[] =>
  sources
    .filter((s) => s.format === 'hls' || s.format === 'mp4')
    .sort(
      (a, b) =>
        Number(a.subtitleType === 'hardsub') -
          Number(b.subtitleType === 'hardsub') ||
        Number(a.format !== 'hls') - Number(b.format !== 'hls') ||
        a.priority - b.priority
    )

const toPlayable = async (s: ApiSource): Promise<PlayableSource> => {
  const url = `${APP_URL}${s.url}`
  const hardsub = s.subtitleType === 'hardsub'
  if (s.format !== 'hls')
    return {
      provider: s.provider,
      url,
      format: s.format,
      hardsub,
      height: null,
      bandwidth: Number.MAX_SAFE_INTEGER,
    }
  await paced()
  const text = await (
    await fetch(url, { signal: AbortSignal.timeout(30_000) })
  ).text()
  const variant = pickVariant(text, url)
  return {
    provider: s.provider,
    url: variant?.url ?? url,
    format: s.format,
    hardsub,
    height: variant?.height ?? null,
    bandwidth: variant?.bandwidth ?? Number.MAX_SAFE_INTEGER,
  }
}

/** Waits for at least one usable source (refreshing once); `[]` when none. */
export const fetchUsable = async (
  malId: number,
  ep: number
): Promise<ApiSource[]> => {
  let pb = await playback(malId, ep)
  if (usable(pb.sub).length === 0) {
    await getJson(`/api/anime/${malId}/episodes/${ep}?refresh=1`, 90_000).catch(
      () => null
    )
    for (let i = 0; i < 10; i++) {
      pb = await playback(malId, ep)
      if (usable(pb.sub).length > 0 && !pb.pending) break
      await sleep(2000)
    }
  }
  return usable(pb.sub)
}

/** Whether the episode has any playable source (used by `pick.ts`). */
export const hasSource = async (malId: number, ep: number): Promise<boolean> =>
  (await fetchUsable(malId, ep).catch(() => [])).length > 0

/**
 * Primary source plus, when another provider exists, a secondary one (a
 * different encode, for realistic positives). The clean source with the
 * smallest lowest variant is primary: bandwidth is limited.
 */
export const resolveSources = async (
  malId: number,
  ep: number
): Promise<{
  primary: PlayableSource
  secondary: PlayableSource | null
} | null> => {
  const list = await fetchUsable(malId, ep).catch(() => [])
  if (list.length === 0) return null
  const tried = await Promise.all(
    list.slice(0, 4).map((s) => toPlayable(s).catch(() => null))
  )
  const ok = tried.filter((p): p is PlayableSource => p !== null)
  if (ok.length === 0) return null
  const byHeight = (a: PlayableSource, b: PlayableSource) =>
    Number(a.hardsub) - Number(b.hardsub) || a.bandwidth - b.bandwidth
  ok.sort(byHeight)
  const primary = ok[0]
  return {
    primary,
    secondary: ok.find((p) => p.provider !== primary.provider) ?? null,
  }
}
