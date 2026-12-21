/**
 * WebGPU backend: the same pass chain as the WebGL2 one, behind the same
 * `FilterBackend` interface.
 *
 * @module domains/player/filters/webgpu/backend
 */
import {
  type HookPass,
  isAnime4kPass,
  loadHooks,
} from '@player/filters/anime4k'
import { planRender } from '@player/filters/pipeline'
import { sourceSize } from '@player/filters/source'
import type {
  FilterBackend,
  FilterSource,
  OutputSize,
  Pass,
  PassId,
} from '@player/filters/types'
import { createResources } from './resources'
import { buildScene, type Scene } from './scene'
import {
  type GpuCanvasContext,
  type GpuDevice,
  type GpuEntry,
  HALF_PRECISION,
} from './types'

/** Creates the backend, or `null` when WebGPU is not available. */
export async function createWebGpuBackend(
  canvas: HTMLCanvasElement = document.createElement('canvas')
): Promise<FilterBackend | null> {
  const gpu = (navigator as unknown as { gpu?: GpuEntry }).gpu
  if (!gpu) return null
  const adapter = await gpu.requestAdapter({
    powerPreference: 'high-performance',
  })
  if (!adapter) return null
  const device: GpuDevice = await adapter.requestDevice({
    requiredFeatures: adapter.features.has(HALF_PRECISION)
      ? [HALF_PRECISION]
      : [],
  })
  const context = canvas.getContext('webgpu') as GpuCanvasContext | null
  if (!context) return null
  const canvasFormat = gpu.getPreferredCanvasFormat()
  context.configure({ device, format: canvasFormat, alphaMode: 'opaque' })
  const resources = createResources(device, canvasFormat)

  let passes: readonly Pass[] = []
  let output: OutputSize = { width: 2, height: 2 }
  let scene: Scene | null = null
  let sceneSource: OutputSize = { width: 0, height: 0 }
  const hooks = new Map<PassId, HookPass[]>()

  const build = (size: OutputSize) => {
    scene?.release()
    scene = buildScene(
      resources,
      planRender(passes, size, output),
      size,
      output,
      hooks
    )
    sceneSource = size
  }

  return {
    kind: 'webgpu',
    canvas,
    async prepare(next) {
      await Promise.all(
        next
          .map((p) => p.id)
          .filter(isAnime4kPass)
          .map(async (id) => hooks.set(id, await loadHooks(id)))
      )
    },
    configure(next, size) {
      passes = next
      output = size
      // Assigning a size clears the canvas, even when it is the same one.
      if (canvas.width !== size.width) canvas.width = size.width
      if (canvas.height !== size.height) canvas.height = size.height
      scene?.release()
      scene = null
    },
    render(source: FilterSource) {
      const size = sourceSize(source)
      if (size.width === 0 || size.height === 0) return
      if (
        !scene ||
        size.width !== sceneSource.width ||
        size.height !== sceneSource.height
      ) {
        build(size)
      }
      const current = scene as Scene
      device.queue.copyExternalImageToTexture(
        { source },
        { texture: current.input },
        [size.width, size.height]
      )
      const encoder = device.createCommandEncoder()
      for (const draw of current.draws) {
        const view = (draw.target ?? context.getCurrentTexture()).createView()
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view,
              loadOp: 'clear',
              storeOp: 'store',
              clearValue: [0, 0, 0, 1],
            },
          ],
        })
        pass.setPipeline(draw.pipeline)
        pass.setBindGroup(0, draw.group)
        pass.draw(3)
        pass.end()
      }
      device.queue.submit([encoder.finish()])
    },
    settled: () => device.queue.onSubmittedWorkDone(),
    dispose() {
      scene?.release()
      scene = null
      device.destroy()
    },
  }
}
