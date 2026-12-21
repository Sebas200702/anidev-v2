/**
 * Fetches the indexed hashes of an episode from the dev lab endpoint.
 *
 * @module domains/search/components/scene-hash-lab/indexed-frames
 */
import type { IndexedFrame } from './types'

/** Indexed frames of `malId` episode `episode`, sorted by time. */
export const loadIndexed = async (malId: number, episode: number) => {
  const res = await fetch(
    `/api/lab/scene-hash?malId=${malId}&episode=${episode}`
  )
  if (!res.ok) throw new Error(`index endpoint answered ${res.status}`)
  const { data } = (await res.json()) as {
    data: { frames: { ptsMs: number; phash: string; dhash: string }[] }
  }
  return data.frames.map(
    (f): IndexedFrame => ({
      ptsMs: f.ptsMs,
      phash: BigInt(`0x${f.phash}`),
      dhash: BigInt(`0x${f.dhash}`),
    })
  )
}
