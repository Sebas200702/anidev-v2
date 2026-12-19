/**
 * Shader program compilation for the WebGL2 backend.
 *
 * @module domains/player/filters/webgl/program
 */
import { fragmentSource, VERTEX_SOURCE } from './shaders'
import type { PassId } from '@player/filters/types'

/** A linked program with its uniform locations. */
export interface GlProgram {
  program: WebGLProgram
  src: WebGLUniformLocation | null
  srcSize: WebGLUniformLocation | null
  dstSize: WebGLUniformLocation | null
  strength: WebGLUniformLocation | null
  flip: WebGLUniformLocation | null
}

function compile(
  gl: WebGL2RenderingContext,
  type: number,
  source: string
): WebGLShader {
  const shader = gl.createShader(type)
  if (!shader) throw new Error('shader allocation failed')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(`shader compile failed: ${log}`)
  }
  return shader
}

/** Links the shared vertex stage with a fragment source. */
export function linkProgram(
  gl: WebGL2RenderingContext,
  source: string
): WebGLProgram {
  const program = gl.createProgram()
  if (!program) throw new Error('program allocation failed')
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX_SOURCE)
  const fragment = compile(gl, gl.FRAGMENT_SHADER, source)
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program)
    gl.deleteProgram(program)
    throw new Error(`program link failed: ${log}`)
  }
  return program
}

/** Builds the program of a pass (`null` = plain copy). */
export function createProgram(
  gl: WebGL2RenderingContext,
  id: PassId | null
): GlProgram {
  const source = fragmentSource(id)
  if (!source) throw new Error(`pass not supported: ${id}`)
  const program = linkProgram(gl, source)
  const at = (name: string) => gl.getUniformLocation(program, name)
  return {
    program,
    src: at('u_src'),
    srcSize: at('u_srcSize'),
    dstSize: at('u_dstSize'),
    strength: at('u_strength'),
    flip: at('u_flip'),
  }
}
