/**
 * Scene layer (S21): answers episode screenshots from the own frame index
 * (`scene_frame`) with anime + episode + time, in the slot where `trace.moe`
 * runs. Hashes the query like the hash layer (`computeQueryHashes`: original
 * and border-trimmed variant), runs the banded lookup per variant and keeps
 * only frames within {@link SCENE_MAX_DISTANCE}.
 *
 * @module domains/search/services/image-search/scene-step
 */

import { animeRepository } from '@anime/repositories/anime'
import type { AnimeDB } from '@anime/types'
import { computeQueryHashes } from '@lib/image-hash'
import { sceneFrameRepository } from '@search/repositories/scene-frame'
import type { ImageSearchSceneMeta } from '@search/schemas/image-search-schema'
import { logger } from '@utils/logger-util'
import { type LayerEnv, settle } from './layers'
import { SCENE_CANDIDATE_LIMIT, SCENE_STEP_TIMEOUT_MS } from './scene-config'
import {
  mergeHitLists,
  pickSceneMatches,
  type SceneMatch,
  sceneSimilarity,
} from './scene-match'

/** Collaborators of the scene layer. */
export type SceneProviders = {
  computeQueryHashes: typeof computeQueryHashes
  findNearest: typeof sceneFrameRepository.findNearest
  findAnimeByMalIds: typeof animeRepository.getManyAnimeByMalIds
}

/** Production collaborators. */
export const defaultSceneProviders = (): SceneProviders => ({
  computeQueryHashes,
  findNearest: sceneFrameRepository.findNearest,
  findAnimeByMalIds: animeRepository.getManyAnimeByMalIds,
})

/** Hashes `bytes` and returns the accepted matches, best first. */
export async function searchScene(
  bytes: Uint8Array,
  deps: Pick<SceneProviders, 'computeQueryHashes' | 'findNearest'>
): Promise<SceneMatch[]> {
  const { variants } = await deps.computeQueryHashes(bytes)
  const lists = await Promise.all(
    variants.map((v) =>
      deps.findNearest({
        phash: v.phash,
        dhash: v.dhash,
        limit: SCENE_CANDIDATE_LIMIT,
      })
    )
  )
  return pickSceneMatches(mergeHitLists(lists))
}

/** Metadata of the best match, in seconds like trace.moe. */
export const toSceneMeta = (match: SceneMatch): ImageSearchSceneMeta =>
  match.segment
    ? // An opening / ending repeats in many episodes: no episode or time (S22).
      {
        malId: match.animeId,
        segment: match.segment,
        similarity: sceneSimilarity(match.distance),
      }
    : {
        malId: match.animeId,
        episode: match.episode,
        from: match.fromMs / 1000,
        to: match.toMs / 1000,
        at: match.ptsMs / 1000,
        similarity: sceneSimilarity(match.distance),
      }

const withTimeout = <T>(run: Promise<T>, ms: number): Promise<T | null> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms)
  })
  return Promise.race([run, late]).finally(() => clearTimeout(timer))
}

const inOrder = (rows: AnimeDB[], ids: number[]): AnimeDB[] => {
  const byId = new Map(rows.map((row) => [row.malId, row]))
  return ids.flatMap((id) => byId.get(id) ?? [])
}

/**
 * Scene step; resolves `true` on an accepted match (every accepted match is
 * confident: the threshold is the 0-false-positive point). Failures and the
 * {@link SCENE_STEP_TIMEOUT_MS} cap leave the state unclean, so nothing
 * transient is cached; a miss is a normal non-answer.
 */
export async function sceneStep(
  env: LayerEnv,
  signal: AbortSignal
): Promise<boolean> {
  const { state, providers } = env
  const bytes = env.input.bytes
  if (!bytes || bytes.byteLength === 0) return false
  state.layersTried.push('scene')
  const scene = providers.scene
  const matches = await settle(env, () =>
    withTimeout(searchScene(bytes, scene), SCENE_STEP_TIMEOUT_MS)
  )
  if (signal.aborted) return false
  if (!matches) {
    state.clean = false
    logger.warn('Scene search failed or timed out; continuing the cascade')
    return false
  }
  if (matches.length === 0) return false
  const ids = matches.map((m) => m.animeId)
  const results = await settle(env, async () =>
    providers.hydrate(inOrder(await scene.findAnimeByMalIds(ids), ids))
  )
  if (signal.aborted) return false
  if (!results) {
    state.clean = false
    return false
  }
  const top = matches[0]
  state.sceneMeta = toSceneMeta(top)
  state.candidates.push({ layer: 'scene', confident: true, results })
  return results.length > 0
}
