/**
 * Scenes served as same-origin files, for markup that sits on every page or
 * pages whose HTML is already heavy.
 *
 * @module shared/components/pixel-scene/scene-files
 * @remarks `?url` emits the very file `./constants` inlines (both are over the
 * asset inline limit, so never a `data:` URI, which `<use>` cannot load). Such
 * a file carries `xmlns`, `id="px-<name>"` and, on each path, a `style` binding
 * it to its `--px-*` tone: page selectors do not reach inside `<use>`, and
 * Firefox drops a `<style>` there, so only inherited custom properties do.
 */
import animeLanding from './art/anime-landing.svg?url'
import mangaLanding from './art/manga-landing.svg?url'
import noResults from './art/no-results.svg?url'
import search from './art/search.svg?url'

export const SCENE_FILES = {
  'anime-landing': animeLanding,
  'manga-landing': mangaLanding,
  'no-results': noResults,
  search,
} as const

/** `viewBox` of each file, repeated on the `<svg>` that `<use>`s it. */
export const SCENE_VIEW_BOXES: Record<keyof typeof SCENE_FILES, string> = {
  'anime-landing': '0 0 124 80',
  'manga-landing': '0 0 124 80',
  'no-results': '0 0 128 64',
  search: '0 0 128 64',
}
