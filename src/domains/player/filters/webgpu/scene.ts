/**
 * GPU resources of one render plan: pipelines, textures, bind groups.
 *
 * @module domains/player/filters/webgpu/scene
 */
import {
  buildGraph,
  type HookPass,
  isAnime4kPass,
} from '@player/filters/anime4k'
import type { RenderPlan } from '@player/filters/pipeline'
import type { OutputSize, PassId } from '@player/filters/types'
import { buildGraphDraws } from './anime4k'
import type { GpuResources } from './resources'
import {
  BUFFER_USAGE,
  type GpuHandle,
  type GpuPipeline,
  type GpuTexture,
  TEXTURE_USAGE,
} from './types'

const SAMPLED = TEXTURE_USAGE.TEXTURE_BINDING | TEXTURE_USAGE.RENDER_ATTACHMENT

/** One draw call of the scene. */
export interface Draw {
  pipeline: GpuPipeline
  group: GpuHandle
  /** Texture the pass renders into, or `null` for the canvas. */
  target: GpuTexture | null
}

/** Textures and draws built for a plan; `release` frees them. */
export interface Scene {
  input: GpuTexture
  draws: Draw[]
  release(): void
}

/** Allocates the textures, uniforms and bind groups of a plan. */
export function buildScene(
  res: GpuResources,
  plan: RenderPlan,
  source: OutputSize,
  output: OutputSize,
  hooks: ReadonlyMap<PassId, HookPass[]>
): Scene {
  const { device } = res
  // Anime4K hands signed, unclamped values between passes (as mpv does).
  const targetFormat = plan.steps.some(
    (step) => step.pass && isAnime4kPass(step.pass.id)
  )
    ? 'rgba16float'
    : 'rgba8unorm'
  const texture = (size: OutputSize, extra: number, format = targetFormat) =>
    device.createTexture({
      size: [size.width, size.height],
      format,
      usage: SAMPLED | extra,
    })
  const input = texture(source, TEXTURE_USAGE.COPY_DST, 'rgba8unorm')
  const targets = plan.targets.map((t) => texture(t, 0))
  const buffers: { destroy(): void }[] = []
  const layers: GpuTexture[] = []
  let read: GpuTexture = input
  let readSize = source
  const draws = plan.steps.flatMap((step): Draw[] => {
    const target = step.target === null ? null : targets[step.target]
    if (step.pass && isAnime4kPass(step.pass.id)) {
      const graph = buildGraph(hooks.get(step.pass.id) ?? [], readSize, output)
      if (!graph || !target) {
        throw new Error(`cannot plan Anime4K pass ${step.pass.id}`)
      }
      const built = buildGraphDraws(res, graph, read, target, targetFormat)
      layers.push(...built.layers)
      read = target
      readSize = { width: step.width, height: step.height }
      return built.draws
    }
    const pipeline = res.pipelineFor(
      step.pass,
      target ? targetFormat : res.canvasFormat
    )
    const uniforms = device.createBuffer({
      size: 32,
      usage: BUFFER_USAGE.UNIFORM | BUFFER_USAGE.COPY_DST,
    })
    buffers.push(uniforms)
    device.queue.writeBuffer(
      uniforms,
      0,
      new Float32Array([
        readSize.width,
        readSize.height,
        step.width,
        step.height,
        step.pass?.strength ?? 0,
        0,
        0,
        0,
      ])
    )
    const group = device.createBindGroup({
      layout: res.layout,
      entries: [
        { binding: 0, resource: { buffer: uniforms } },
        { binding: 1, resource: read.createView() },
        { binding: 2, resource: res.sampler },
      ],
    })
    if (target) {
      read = target
      readSize = { width: step.width, height: step.height }
    }
    return [{ pipeline, group, target }]
  })
  return {
    input,
    draws,
    release() {
      for (const b of buffers) b.destroy()
      for (const t of targets) t.destroy()
      for (const t of layers) t.destroy()
      input.destroy()
    },
  }
}
