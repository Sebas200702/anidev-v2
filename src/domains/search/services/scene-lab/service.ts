/**
 * Dev-only scene-hash lab reads, exposed to page routes through a service.
 *
 * @module domains/search/services/scene-lab/service
 */
import { sceneFrameLabRepository } from '@search/repositories/scene-frame'

/** Thin pass-through over the lab repository (pages never import repositories). */
export const sceneLabService = {
  listIndexedAnime: sceneFrameLabRepository.listIndexedAnime,
  findIndexedEpisode: sceneFrameLabRepository.findIndexedEpisode,
  listEpisodeHashes: sceneFrameLabRepository.listEpisodeHashes,
}
