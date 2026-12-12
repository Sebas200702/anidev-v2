/**
 * WebGL2 backend: ping-pong fragment passes into the output canvas.
 *
 * @module domains/player/filters/webgl/backend
 * @remarks The canvas keeps `preserveDrawingBuffer` off; read it (for
 * example `createImageBitmap(canvas)`) in the same task as `render`.
 */
import { planRender, type RenderPlan } from '../pipeline'
import { sourceSize } from '../source'
import type { FilterBackend, FilterSource, OutputSize, Pass } from '../types'
import { createProgram, type GlProgram } from './program'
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
  const programs = new Map<string, GlProgram>()
  const vao = gl.createVertexArray()

  const inputTexture = makeTexture(gl, 1, 1)

  const freeTargets = () => {
    for (const t of targets) freeTarget(gl, t)
    targets = []
  }

  const programFor = (pass: Pass | null) => {
    const key = pass?.id ?? 'copy'
    let program = programs.get(key)
    if (!program) {
      program = createProgram(gl, pass?.id ?? null)
      programs.set(key, program)
    }
    return program
  }

  const build = (size: OutputSize) => {
    freeTargets()
    plan = planRender(passes, size, output)
    planSource = size
    targets = plan.targets.map((t) => makeTarget(gl, t.width, t.height))
  }

  return {
    kind: 'webgl2',
    canvas,
    configure(next, size) {
      passes = next
      output = size
      canvas.width = size.width
      canvas.height = size.height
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
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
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
      for (const step of (plan as RenderPlan).steps) {
        const target = step.target === null ? null : targets[step.target]
        gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null)
        gl.viewport(0, 0, step.width, step.height)
        const program = programFor(step.pass)
        // biome-ignore lint/correctness/useHookAtTopLevel: WebGL `useProgram`, not a React hook
        gl.useProgram(program.program)
        gl.activeTexture(gl.TEXTURE0)
        gl.bindTexture(gl.TEXTURE_2D, input)
        gl.uniform1i(program.src, 0)
        gl.uniform2f(program.srcSize, inputSize.width, inputSize.height)
        gl.uniform2f(program.dstSize, step.width, step.height)
        gl.uniform1f(program.strength, step.pass?.strength ?? 0)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        if (target) {
          input = target.texture
          inputSize = { width: step.width, height: step.height }
        }
      }
    },
    dispose() {
      freeTargets()
      for (const p of programs.values()) gl.deleteProgram(p.program)
      programs.clear()
      gl.deleteTexture(inputTexture)
      gl.deleteVertexArray(vao)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
