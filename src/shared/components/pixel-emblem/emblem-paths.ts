/**
 * The paths of each emblem, read from `sprite.svg`.
 *
 * @module shared/components/pixel-emblem/emblem-paths
 */
import sprite from './sprite.svg?raw'
import type { PixelEmblemName } from './types'

const SYMBOL = /<symbol id="emb-([\w-]+)"[^>]*>(.*?)<\/symbol>/gs

const PATHS = new Map(
  [...sprite.matchAll(SYMBOL)].map(([, name, paths]) => [name, paths])
)

/** Inner SVG markup of the emblem `name`. */
export const emblemPaths = (name: PixelEmblemName): string =>
  PATHS.get(name) ?? ''
