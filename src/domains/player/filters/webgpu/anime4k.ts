/**
 * WebGPU execution of an Anime4K pass graph (CNN layers as render passes).
 *
 * @module domains/player/filters/webgpu/anime4k
 */
import type { Anime4kGraph } from '@player/filters/anime4k'
import type { GpuResources } from './resources'
import {
  type GpuHandle,
  type GpuPipeline,
  type GpuTexture,
  TEXTURE_USAGE,
} from './types'

/** Format of the signed layer activations. */
const LAYER_FORMAT = 'rgba16float'

/** One draw of a graph. */
export interface GraphDraw {
  pipeline: GpuPipeline
  group: GpuHandle
  target: GpuTexture
}

/**
 * Builds the draws of a graph.
 *
 * @param input Texture behind `MAIN` before the shader runs.
 * @param final Texture the last step renders into (owned by the plan).
 * @param finalFormat Format of `final`.
 * @returns The draws and the layer textures to destroy on release.
 */
export function buildGraphDraws(
  res: GpuResources,
  graph: Anime4kGraph,
  input: GpuTexture,
  final: GpuTexture,
  finalFormat: string
): { draws: GraphDraw[]; layers: GpuTexture[] } {
  const layers: GpuTexture[] = []
  const textures = new Map<number, GpuTexture>([[0, input]])
  for (const texture of graph.textures) {
    if (texture.id === 0) continue
    if (texture.id === graph.final) {
      textures.set(texture.id, final)
      continue
    }
    const layer = res.device.createTexture({
      size: [texture.width, texture.height],
      format: LAYER_FORMAT,
      usage: TEXTURE_USAGE.TEXTURE_BINDING | TEXTURE_USAGE.RENDER_ATTACHMENT,
    })
    layers.push(layer)
    textures.set(texture.id, layer)
  }
  const draws = graph.steps.map((step) => {
    const last = step.output === graph.final
    const pipeline = res.hooks.pipeline(
      step.hook,
      last ? finalFormat : LAYER_FORMAT
    )
    const group = res.device.createBindGroup({
      layout: res.hooks.layout(step.inputs.length),
      entries: [
        { binding: 0, resource: res.sampler },
        ...step.inputs.map((bound, index) => ({
          binding: index + 1,
          resource: (textures.get(bound.texture) as GpuTexture).createView(),
        })),
      ],
    })
    return { pipeline, group, target: textures.get(step.output) as GpuTexture }
  })
  return { draws, layers }
}
