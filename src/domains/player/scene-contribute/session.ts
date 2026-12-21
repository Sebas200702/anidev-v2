/**
 * Session call of the contributor.
 *
 * @module domains/player/scene-contribute/session
 */
import type {
  ContributeDevice,
  ContributeTarget,
  SceneSession,
  WantedRange,
} from './types'

export const SESSION_URL = '/api/scene/contribute/session'

const isRange = (v: unknown): v is WantedRange =>
  !!v &&
  Number.isFinite((v as WantedRange).startMs) &&
  Number.isFinite((v as WantedRange).endMs)

/**
 * Asks for a session; resolves `null` on any failure or a `null` token, so
 * the caller has one "do nothing" branch.
 */
export const requestSession = async (
  target: ContributeTarget,
  device: ContributeDevice,
  fetchImpl: typeof fetch,
  signal?: AbortSignal
): Promise<(SceneSession & { token: string }) | null> => {
  try {
    const res = await fetchImpl(SESSION_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        animeId: target.animeId,
        episode: target.episode,
        sourceId: target.sourceId,
        durationMs: Math.round(target.durationMs),
        device,
      }),
      signal,
    })
    if (!res.ok) return null
    const data = (await res.json())?.data as SceneSession | undefined
    if (!data || typeof data.token !== 'string' || !data.token) return null
    if (!(data.fps > 0) || !Array.isArray(data.wanted)) return null
    const wanted = data.wanted.filter(isRange)
    if (wanted.length === 0) return null
    return { ...data, wanted, token: data.token }
  } catch {
    return null
  }
}
