/**
 * Translation of an mpv hook pass into a WGSL fragment module.
 *
 * @module domains/player/filters/anime4k/wgsl/util
 * @remarks Handles exactly the constructs the Anime4K CNN shaders use
 * (`mat4 * vec4` accumulation, depth-to-space); any other GLSL left in the
 * body makes the translation throw. Texture reads are shared first, see
 * `hoistTaps`.
 */
import { hoistTaps } from '@player/filters/anime4k/taps'
import type { HookPass } from '@player/filters/anime4k/types'

const HEADER = `
struct VOut {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
}
@vertex
fn vs(@builtin(vertex_index) i: u32) -> VOut {
  let p = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  var o: VOut;
  o.uv = p;
  o.pos = vec4f(p.x * 2.0 - 1.0, 1.0 - p.y * 2.0, 0.0, 1.0);
  return o;
}
@group(0) @binding(0) var smp: sampler;
var<private> g_pos: vec2f;
`

/** Options of {@link hookToWgsl}. */
export interface WgslOptions {
  /**
   * Runs the convolutions in half precision (`shader-f16`): same picture,
   * about twice the throughput on most GPUs.
   */
  half?: boolean
}

/** Variable name of the texture bound to a texture name. */
export const textureName = (texture: string): string => `${texture}_t`

const prelude = (name: string, binding: number, vec4: string) =>
  `@group(0) @binding(${binding}) var ${textureName(name)}: texture_2d<f32>;
fn ${name}_size_() -> vec2f { return vec2f(textureDimensions(${textureName(name)})); }
fn ${name}_tex(p: vec2f) -> ${vec4} { return ${vec4}(textureSampleLevel(${textureName(name)}, smp, p, 0.0)); }
fn ${name}_texOff(o: vec2f) -> ${vec4} { return ${name}_tex(g_pos + o / ${name}_size_()); }
`

/** GLSL expression syntax to WGSL; the shaders use a tiny subset. */
const convertLine = (line: string, suffix: string): string =>
  line
    .replace(/vec4 hook\(\)/, `fn hook() -> vec4${suffix}`)
    .replace(/^(\s*)(vec4|vec2|ivec2|float)\s+(\w+)\s*=/, '$1var $3 =')
    .replace(/\bmat4\(/g, `mat4x4${suffix}(`)
    .replace(/\bivec2\(/g, 'vec2i(')
    .replace(/\bvec4\(/g, `vec4${suffix}(`)
    .replace(/\bvec([23])\(/g, 'vec$1f(')
    .replace(/\b(\w+)_size\b/g, '$1_size_()')
    .replace(/\b(\w+)_pt\b/g, '(vec2f(1.0) / $1_size_())')
    .replace(/\b\w+_pos\b/g, 'g_pos')

/** Leftovers that mean a GLSL construct was not translated. */
const GLSL_LEFTOVER =
  /#define|\bvec[234]\(|\bivec2\(|\bmat4\(|\bfloat\s+\w+\s*=/

/**
 * Builds the WGSL module of one pass: bindings 1.. are the bound textures in
 * first-use order, binding 0 is the linear sampler.
 */
export function hookToWgsl(hook: HookPass, options: WgslOptions = {}): string {
  const binds = [...new Set(hook.binds)]
  const source = hoistTaps(hook)
  // Depth-to-space is position math: only the convolutions go half.
  const half = Boolean(options.half) && source.includes('mat4(')
  const suffix = half ? 'h' : 'f'
  const vec4 = `vec4${suffix}`
  const body = source
    .split('\n')
    .map((line) => convertLine(line, suffix))
    .join('\n')
  if (GLSL_LEFTOVER.test(body)) {
    throw new Error(`pass "${hook.desc}" has GLSL that WGSL cannot take`)
  }
  return `${half ? 'enable f16;\n' : ''}${HEADER}
fn relu(v: ${vec4}) -> ${vec4} { return max(v, ${vec4}(0.0)); }
${binds.map((n, i) => prelude(n, i + 1, vec4)).join('')}${body}
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  g_pos = in.uv;
  return vec4f(hook());
}
`
}
