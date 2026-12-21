/**
 * Layouts and pipelines of the Anime4K hook passes (WebGPU).
 *
 * @module domains/player/filters/webgpu/hook-pipelines
 */
import { type HookPass, hookToWgsl } from '@player/filters/anime4k'
import {
  type GpuDevice,
  type GpuHandle,
  type GpuPipeline,
  HALF_PRECISION,
} from './types'

const FRAGMENT = 0x2

/** Caches of one device for hook passes. */
export interface HookPipelines {
  /** Bind group layout of a pass reading `count` textures. */
  layout(count: number): GpuHandle
  pipeline(hook: HookPass, format: string): GpuPipeline
}

/** Creates the caches; layouts are shared by binding count. */
export function createHookPipelines(device: GpuDevice): HookPipelines {
  const half = device.features.has(HALF_PRECISION)
  const layouts = new Map<number, { bind: GpuHandle; pipeline: GpuHandle }>()
  const pipelines = new Map<HookPass, Map<string, GpuPipeline>>()
  const layoutFor = (count: number) => {
    let found = layouts.get(count)
    if (!found) {
      const bind = device.createBindGroupLayout({
        entries: [
          { binding: 0, visibility: FRAGMENT, sampler: { type: 'filtering' } },
          ...Array.from({ length: count }, (_, index) => ({
            binding: index + 1,
            visibility: FRAGMENT,
            texture: { sampleType: 'float' },
          })),
        ],
      })
      found = {
        bind,
        pipeline: device.createPipelineLayout({ bindGroupLayouts: [bind] }),
      }
      layouts.set(count, found)
    }
    return found
  }
  return {
    layout: (count) => layoutFor(count).bind,
    pipeline(hook, format) {
      let byFormat = pipelines.get(hook)
      if (!byFormat) {
        byFormat = new Map()
        pipelines.set(hook, byFormat)
      }
      let pipeline = byFormat.get(format)
      if (!pipeline) {
        const module = device.createShaderModule({
          code: hookToWgsl(hook, { half }),
        })
        pipeline = device.createRenderPipeline({
          layout: layoutFor(hook.binds.length).pipeline,
          vertex: { module, entryPoint: 'vs' },
          fragment: { module, entryPoint: 'fs', targets: [{ format }] },
          primitive: { topology: 'triangle-list' },
        })
        byFormat.set(format, pipeline)
      }
      return pipeline
    },
  }
}
