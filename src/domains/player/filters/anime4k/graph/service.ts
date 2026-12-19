/**
 * Pass graph of an mpv hook shader: sizes, binds and saved textures.
 *
 * @module domains/player/filters/anime4k/graph/service
 */
import { evalExpression } from '@player/filters/anime4k/parse'
import type {
  Anime4kGraph,
  GraphStep,
  GraphTexture,
  HookPass,
  TextureSize,
} from '@player/filters/anime4k/types'

/**
 * Resolves the hooks of one shader file for a concrete input and output.
 *
 * @param main Size of the input image (`MAIN` before the shader runs).
 * @param output Size of the final canvas, used by `//!WHEN` conditions.
 * @returns The graph, or `null` when a `//!WHEN` condition says to skip the
 * whole file.
 */
export function buildGraph(
  hooks: readonly HookPass[],
  main: TextureSize,
  output: TextureSize
): Anime4kGraph | null {
  const textures: GraphTexture[] = [{ id: 0, ...main }]
  const named: Record<string, number> = { MAIN: 0 }
  const steps: GraphStep[] = []
  for (const hook of hooks) {
    const sizes: Record<string, TextureSize> = { OUTPUT: output }
    for (const [name, id] of Object.entries(named)) sizes[name] = textures[id]
    if (hook.when && evalExpression(hook.when, sizes) === 0) return null
    const width = Math.round(evalExpression(hook.width, sizes))
    const height = Math.round(evalExpression(hook.height, sizes))
    const inputs = hook.binds.map((name) => {
      const texture = named[name]
      if (texture === undefined) {
        throw new Error(`pass "${hook.desc}" binds unknown texture ${name}`)
      }
      return { name, texture }
    })
    const id = textures.length
    textures.push({ id, width, height })
    steps.push({ hook, inputs, output: id, width, height })
    named[hook.save] = id
  }
  const last = steps.at(-1)
  if (!last) throw new Error('shader has no passes')
  return { textures, steps, final: last.output }
}
