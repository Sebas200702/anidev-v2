/**
 * Lazy loader of the vendored Anime4K shader files.
 *
 * @module domains/player/filters/anime4k/source/service
 * @remarks Each file is its own chunk (`import()` of the raw text), fetched
 * the first time a pass that needs it is configured, then parsed once.
 */
import { ANIME4K_PASS_IDS } from '@player/filters/anime4k/constants'
import { parseHooks } from '@player/filters/anime4k/parse'
import type { HookPass } from '@player/filters/anime4k/types'

/** Id of a pass backed by an Anime4K shader file. */
export type Anime4kPassId = (typeof ANIME4K_PASS_IDS)[number]

/** Narrows a pass id to the Anime4K ones. */
export function isAnime4kPass(id: string): id is Anime4kPassId {
  return (ANIME4K_PASS_IDS as readonly string[]).includes(id)
}

/** Raw text loaders; injectable for tests. */
export type ShaderTextLoaders = Record<Anime4kPassId, () => Promise<string>>

const DEFAULT_LOADERS: ShaderTextLoaders = {
  'anime4k-restore-s': async () =>
    (
      await import(
        '@player/filters/anime4k/vendor/Anime4K_Restore_CNN_S.glsl?raw'
      )
    ).default,
  'anime4k-upscale-s': async () =>
    (
      await import(
        '@player/filters/anime4k/vendor/Anime4K_Upscale_CNN_x2_S.glsl?raw'
      )
    ).default,
  'anime4k-restore-m': async () =>
    (
      await import(
        '@player/filters/anime4k/vendor/Anime4K_Restore_CNN_M.glsl?raw'
      )
    ).default,
  'anime4k-upscale-m': async () =>
    (
      await import(
        '@player/filters/anime4k/vendor/Anime4K_Upscale_CNN_x2_M.glsl?raw'
      )
    ).default,
  'anime4k-restore-soft-s': async () =>
    (
      await import(
        '@player/filters/anime4k/vendor/Anime4K_Restore_CNN_Soft_S.glsl?raw'
      )
    ).default,
  'anime4k-restore-soft-m': async () =>
    (
      await import(
        '@player/filters/anime4k/vendor/Anime4K_Restore_CNN_Soft_M.glsl?raw'
      )
    ).default,
}

const cache = new Map<Anime4kPassId, Promise<HookPass[]>>()

/** Loads and parses the shader of a pass; later calls reuse the result. */
export function loadHooks(
  id: Anime4kPassId,
  loaders: ShaderTextLoaders = DEFAULT_LOADERS
): Promise<HookPass[]> {
  if (loaders !== DEFAULT_LOADERS) return loaders[id]().then(parseHooks)
  let hooks = cache.get(id)
  if (!hooks) {
    hooks = loaders[id]().then(parseHooks)
    hooks.catch(() => cache.delete(id))
    cache.set(id, hooks)
  }
  return hooks
}
