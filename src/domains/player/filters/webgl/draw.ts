/**
 * Draws the fixed (non-graph) passes of the WebGL2 backend.
 *
 * @module domains/player/filters/webgl/draw
 */
import type { PassStep } from '@player/filters/pipeline'
import type { OutputSize, Pass } from '@player/filters/types'
import { createProgram, type GlProgram } from './program'

/** Program cache plus the draw of one plan step. */
export function createPassDrawer(gl: WebGL2RenderingContext) {
  const programs = new Map<string, GlProgram>()
  const programFor = (pass: Pass | null) => {
    const key = pass?.id ?? 'copy'
    let program = programs.get(key)
    if (!program) {
      program = createProgram(gl, pass?.id ?? null)
      programs.set(key, program)
    }
    return program
  }
  return {
    /** Draws a step reading `input` into `framebuffer` (`null` = canvas). */
    draw(
      step: PassStep,
      input: WebGLTexture,
      inputSize: OutputSize,
      framebuffer: WebGLFramebuffer | null
    ) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
      gl.viewport(0, 0, step.width, step.height)
      const program = programFor(step.pass)
      // biome-ignore lint/correctness/useHookAtTopLevel: WebGL useProgram, not a React hook
      gl.useProgram(program.program)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, input)
      gl.uniform1i(program.src, 0)
      gl.uniform2f(program.srcSize, inputSize.width, inputSize.height)
      gl.uniform2f(program.dstSize, step.width, step.height)
      gl.uniform1f(program.strength, step.pass?.strength ?? 0)
      gl.uniform1f(program.flip, framebuffer ? 1 : -1)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      for (const p of programs.values()) gl.deleteProgram(p.program)
      programs.clear()
    },
  }
}
