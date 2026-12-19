/**
 * Device-level WebGPU resources shared by every scene.
 *
 * @module domains/player/filters/webgpu/resources
 */
import type { Pass } from '@player/filters/types'
import { createHookPipelines, type HookPipelines } from './hook-pipelines'
import { wgslSource } from './shaders'
import type { GpuDevice, GpuHandle, GpuPipeline } from './types'

const FRAGMENT = 0x2

/** Layout, sampler and pipeline cache of one device. */
export interface GpuResources {
  device: GpuDevice
  canvasFormat: string
  sampler: GpuHandle
  layout: GpuHandle
  /** Pipelines of the Anime4K hook passes. */
  hooks: HookPipelines
  pipelineFor(pass: Pass | null, format: string): GpuPipeline
}

/** Creates the shared layout, sampler and pipeline cache. */
export function createResources(
  device: GpuDevice,
  canvasFormat: string
): GpuResources {
  // Explicit layout: auto layouts drop bindings a pass does not read.
  const layout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: FRAGMENT, texture: { sampleType: 'float' } },
      { binding: 2, visibility: FRAGMENT, sampler: { type: 'filtering' } },
    ],
  })
  const pipelineLayout = device.createPipelineLayout({
    bindGroupLayouts: [layout],
  })
  const cache = new Map<string, GpuPipeline>()
  return {
    device,
    canvasFormat,
    layout,
    hooks: createHookPipelines(device),
    sampler: device.createSampler({ magFilter: 'linear', minFilter: 'linear' }),
    pipelineFor(pass, format) {
      const key = `${pass?.id ?? 'copy'}:${format}`
      let pipeline = cache.get(key)
      if (!pipeline) {
        const code = wgslSource(pass?.id ?? null)
        if (!code) throw new Error(`pass not supported: ${pass?.id}`)
        const module = device.createShaderModule({ code })
        pipeline = device.createRenderPipeline({
          layout: pipelineLayout,
          vertex: { module, entryPoint: 'vs' },
          fragment: { module, entryPoint: 'fs', targets: [{ format }] },
          primitive: { topology: 'triangle-list' },
        })
        cache.set(key, pipeline)
      }
      return pipeline
    },
  }
}
