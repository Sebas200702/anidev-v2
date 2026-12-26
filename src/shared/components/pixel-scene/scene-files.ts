/**
 * Scenes served as same-origin files, for markup that sits on every page.
 *
 * @module shared/components/pixel-scene/scene-files
 * @remarks `?url` emits the very file `./constants` inlines (both are over the
 * asset inline limit, so never a `data:` URI, which `<use>` cannot load). Such
 * a file carries `xmlns`, `id="px-<name>"` and, on each path, a `style` binding
 * it to its `--px-*` tone: page selectors do not reach inside `<use>`, and
 * Firefox drops a `<style>` there, so only inherited custom properties do.
 */
import noResults from './art/no-results.svg?url'
import search from './art/search.svg?url'

export const SCENE_FILES = { 'no-results': noResults, search } as const
