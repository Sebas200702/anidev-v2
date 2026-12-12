/**
 * GPU resources of one render plan: pipelines, textures, bind groups.
 *
 * @module domains/player/filters/webgpu/scene
 */
import type { RenderPlan } from '../pipeline'
import type { OutputSize } from '../types'
import type { GpuResources } from './resources'
import {
  BUFFER_USAGE,
  type GpuHandle,
  type GpuPipeline,
  type GpuTexture,
  TEXTURE_USAGE,
} from './types'

const TARGET_FORMAT = 'rgba8unorm'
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
  source: OutputSize
): Scene {
  const { device } = res
  const texture = (size: OutputSize, extra: number) =>
    device.createTexture({
      size: [size.width, size.height],
      format: TARGET_FORMAT,
      usage: SAMPLED | extra,
    })
  const input = texture(source, TEXTURE_USAGE.COPY_DST)
  const targets = plan.targets.map((t) => texture(t, 0))
  const buffers: { destroy(): void }[] = []
  let read: GpuTexture = input
  let readSize = source
  const draws = plan.steps.map((step) => {
    const target = step.target === null ? null : targets[step.target]
    const pipeline = res.pipelineFor(
      step.pass,
      target ? TARGET_FORMAT : res.canvasFormat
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
    return { pipeline, group, target }
  })
  return {
    input,
    draws,
    release() {
      for (const b of buffers) b.destroy()
      for (const t of targets) t.destroy()
      input.destroy()
    },
  }
}
