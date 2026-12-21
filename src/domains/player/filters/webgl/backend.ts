/**
 * WebGL2 backend: ping-pong fragment passes into the output canvas.
 *
 * @module domains/player/filters/webgl/backend
 * @remarks The canvas keeps `preserveDrawingBuffer` off; read it (for
 * example `createImageBitmap(canvas)`) in the same task as `render`.
 */
import {
  type HookPass,
  isAnime4kPass,
  loadHooks,
} from '@player/filters/anime4k'
import { planRender, type RenderPlan } from '@player/filters/pipeline'
import { sourceSize } from '@player/filters/source'
import type {
  FilterBackend,
  FilterSource,
  OutputSize,
  Pass,
  PassId,
} from '@player/filters/types'
import {
  createGraphRunner,
  freeGraph,
  planGraphs,
  type StepGraph,
} from './anime4k'
import { createPassDrawer } from './draw'
import { waitForGpu } from './fence'
import { freeTarget, makeTarget, makeTexture, type Target } from './texture'

/** Creates the backend, or `null` when WebGL2 is not available. */
export function createWebGl2Backend(
  canvas: HTMLCanvasElement = document.createElement('canvas')
): FilterBackend | null {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
  })
  if (!gl) return null

  let passes: readonly Pass[] = []
  let output: OutputSize = { width: 2, height: 2 }
  let plan: RenderPlan | null = null
  let planSource: OutputSize = { width: 0, height: 0 }
  let targets: Target[] = []
  let graphs = new Map<number, StepGraph>()
  const hooks = new Map<PassId, HookPass[]>()
  const runner = createGraphRunner(gl)
  const drawer = createPassDrawer(gl)
  const floatTargets = Boolean(
    gl.getExtension('EXT_color_buffer_float') ||
      gl.getExtension('EXT_color_buffer_half_float')
  )
  const vao = gl.createVertexArray()
  const inputTexture = makeTexture(gl, 1, 1)

  const freeTargets = () => {
    for (const t of targets) freeTarget(gl, t)
    targets = []
    for (const { targets: layers } of graphs.values()) freeGraph(gl, layers)
    graphs.clear()
  }

  const build = (size: OutputSize) => {
    freeTargets()
    plan = planRender(passes, size, output)
    planSource = size
    // Anime4K hands signed, unclamped values between passes (as mpv does).
    const float = plan.steps.some(
      (step) => step.pass && isAnime4kPass(step.pass.id)
    )
    targets = plan.targets.map((t) => makeTarget(gl, t.width, t.height, float))
    graphs = planGraphs(gl, plan, size, output, hooks)
  }

  return {
    kind: 'webgl2',
    canvas,
    async prepare(next) {
      const needed = next.map((p) => p.id).filter(isAnime4kPass)
      if (needed.length > 0 && !floatTargets) {
        throw new Error('float render targets are not available')
      }
      await Promise.all(
        needed.map(async (id) => hooks.set(id, await loadHooks(id)))
      )
    },
    configure(next, size) {
      passes = next
      output = size
      // Assigning a size clears the canvas, even when it is the same one.
      if (canvas.width !== size.width) canvas.width = size.width
      if (canvas.height !== size.height) canvas.height = size.height
      plan = null
    },
    render(source: FilterSource) {
      const size = sourceSize(source)
      if (size.width === 0 || size.height === 0) return
      if (
        !plan ||
        size.width !== planSource.width ||
        size.height !== planSource.height
      ) {
        build(size)
      }
      gl.bindTexture(gl.TEXTURE_2D, inputTexture)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA8,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        source
      )
      gl.bindVertexArray(vao)
      let input: WebGLTexture = inputTexture
      let inputSize = size
      for (const [index, step] of (plan as RenderPlan).steps.entries()) {
        const target = step.target === null ? null : targets[step.target]
        const cnn = graphs.get(index)
        if (cnn) {
          runner.run(cnn.graph, cnn.targets, input, target?.framebuffer ?? null)
        } else {
          drawer.draw(step, input, inputSize, target?.framebuffer ?? null)
        }
        if (target) {
          input = target.texture
          inputSize = { width: step.width, height: step.height }
        }
      }
    },
    settled: () => waitForGpu(gl),
    dispose() {
      freeTargets()
      drawer.dispose()
      runner.dispose()
      gl.deleteTexture(inputTexture)
      gl.deleteVertexArray(vao)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
