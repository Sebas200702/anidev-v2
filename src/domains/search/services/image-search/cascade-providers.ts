/**
 * The collaborators of one search: the production ones, unless a dependency
 * replaces them.
 *
 * @module domains/search/services/image-search/cascade-providers
 */

import { imageSearchRepository } from '@search/repositories/image-search'
import { searchAnimeTrace } from './animetrace'
import { defaultEntryProviders } from './entry-providers'
import { defaultGroundedProviders } from './grounded-providers'
import { hydrateAnimeCards } from './hydrate'
import type { CascadeProviders } from './layers'
import { defaultSceneProviders } from './scene-step'
import type { ImageSearchDeps } from './service-types'
import { searchTraceMoe } from './trace-moe'
import { searchWithVisionLlm } from './vision-llm'

export function resolveProviders(deps?: ImageSearchDeps): CascadeProviders {
  return {
    searchTraceMoe: deps?.searchTraceMoe ?? searchTraceMoe,
    searchAnimeTrace: deps?.searchAnimeTrace ?? searchAnimeTrace,
    searchWithVisionLlm: deps?.searchWithVisionLlm ?? searchWithVisionLlm,
    findByAnilistIds:
      deps?.findByAnilistIds ?? imageSearchRepository.findByAnilistIds,
    findByTitles: deps?.findByTitles ?? imageSearchRepository.findByTitles,
    hydrate: deps?.hydrate ?? hydrateAnimeCards,
    scene: { ...defaultSceneProviders(), ...deps?.scene },
    entries: { ...defaultEntryProviders(), ...deps?.entries },
    grounded: { ...defaultGroundedProviders(), ...deps?.grounded },
  }
}
