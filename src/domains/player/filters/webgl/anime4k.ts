/**
 * WebGL2 execution of an Anime4K pass graph (CNN layers as fragment passes).
 *
 * @module domains/player/filters/webgl/anime4k
 */
import {
  type Anime4kGraph,
  buildGraph,
  type HookPass,
  hookToGlsl,
  isAnime4kPass,
  samplerName,
} from '@player/filters/anime4k'
import type { RenderPlan } from '@player/filters/pipeline'
import type { OutputSize, PassId } from '@player/filters/types'
import { linkProgram } from './program'
import { freeTarget, makeTarget, type Target } from './texture'

/** Intermediate textures of one graph, by texture id. */
export type GraphTargets = Map<number, Target>

interface HookProgram {
  program: WebGLProgram
  samplers: (WebGLUniformLocation | null)[]
  flip: WebGLUniformLocation | null
}

/** Allocates the RGBA16F textures of every step except the last. */
function allocateGraph(
  gl: WebGL2RenderingContext,
  graph: Anime4kGraph
): GraphTargets {
  const targets: GraphTargets = new Map()
  for (const texture of graph.textures) {
    if (texture.id === 0 || texture.id === graph.final) continue
    targets.set(texture.id, makeTarget(gl, texture.width, texture.height, true))
  }
  return targets
}

/** Graph and layer textures of one plan step. */
export interface StepGraph {
  graph: Anime4kGraph
  targets: GraphTargets
}

/**
 * Resolves and allocates the graph of every Anime4K step of a plan, by step
 * index.
 *
 * @param source Size of the image entering the plan.
 */
export function planGraphs(
  gl: WebGL2RenderingContext,
  plan: RenderPlan,
  source: OutputSize,
  output: OutputSize,
  hooks: ReadonlyMap<PassId, HookPass[]>
): Map<number, StepGraph> {
  const graphs = new Map<number, StepGraph>()
  let inputSize = source
  plan.steps.forEach((step, index) => {
    if (step.pass && isAnime4kPass(step.pass.id)) {
      const graph = buildGraph(hooks.get(step.pass.id) ?? [], inputSize, output)
      if (!graph) throw new Error(`cannot plan Anime4K pass ${step.pass.id}`)
      graphs.set(index, { graph, targets: allocateGraph(gl, graph) })
    }
    if (step.target !== null) {
      inputSize = { width: step.width, height: step.height }
    }
  })
  return graphs
}

/** Releases the textures of a graph. */
export function freeGraph(gl: WebGL2RenderingContext, targets: GraphTargets) {
  for (const target of targets.values()) freeTarget(gl, target)
  targets.clear()
}

/** Compiles hook programs once per context and runs graphs with them. */
export function createGraphRunner(gl: WebGL2RenderingContext) {
  const programs = new Map<HookPass, HookProgram>()
  const programFor = (hook: HookPass): HookProgram => {
    let found = programs.get(hook)
    if (!found) {
      const program = linkProgram(gl, hookToGlsl(hook))
      found = {
        program,
        samplers: hook.binds.map((name) =>
          gl.getUniformLocation(program, samplerName(name))
        ),
        flip: gl.getUniformLocation(program, 'u_flip'),
      }
      programs.set(hook, found)
    }
    return found
  }
  return {
    /**
     * Draws every step; the last one goes to `finalFramebuffer` (the plan's
     * target or the canvas), the others to `targets`.
     *
     * @param input Texture behind `MAIN` before the shader runs.
     */
    run(
      graph: Anime4kGraph,
      targets: GraphTargets,
      input: WebGLTexture,
      finalFramebuffer: WebGLFramebuffer | null
    ) {
      const textureOf = (id: number) =>
        id === 0 ? input : (targets.get(id)?.texture as WebGLTexture)
      for (const step of graph.steps) {
        const last = step.output === graph.final
        const target = last ? null : targets.get(step.output)
        gl.bindFramebuffer(
          gl.FRAMEBUFFER,
          last ? finalFramebuffer : (target?.framebuffer ?? null)
        )
        gl.viewport(0, 0, step.width, step.height)
        const { program, samplers, flip } = programFor(step.hook)
        // biome-ignore lint/correctness/useHookAtTopLevel: WebGL useProgram, not a React hook
        gl.useProgram(program)
        gl.uniform1f(flip, last && finalFramebuffer === null ? -1 : 1)
        step.inputs.forEach((bound, unit) => {
          gl.activeTexture(gl.TEXTURE0 + unit)
          gl.bindTexture(gl.TEXTURE_2D, textureOf(bound.texture))
          gl.uniform1i(samplers[unit], unit)
        })
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
      gl.activeTexture(gl.TEXTURE0)
    },
    dispose() {
      for (const { program } of programs.values()) gl.deleteProgram(program)
      programs.clear()
    },
  }
}
