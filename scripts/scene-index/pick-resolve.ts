/**
 * Source availability checks of the pilot selection.
 *
 * @module scripts/scene-index/pick-resolve
 */
import { hasSource } from './resolve-source'

/** Every episode must resolve; runs a few checks at a time. */
export const allResolve = async (
  malId: number,
  eps: number[]
): Promise<boolean> => {
  for (let i = 0; i < eps.length; i += 3) {
    const ok = await Promise.all(
      eps.slice(i, i + 3).map((e) => hasSource(malId, e))
    )
    if (ok.includes(false)) return false
  }
  return true
}
