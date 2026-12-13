/**
 * Translation of an mpv hook pass into a WGSL fragment module.
 *
 * @module domains/player/filters/anime4k/wgsl/util
 * @remarks Handles exactly the constructs the Anime4K CNN shaders use
 * (`#define` accessors, `mat4 * vec4` accumulation, depth-to-space); any other
 * GLSL left in the body makes the translation throw.
 */
import type { HookPass } from '../types'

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

/** Variable name of the texture bound to a texture name. */
export const textureName = (texture: string): string => `${texture}_t`

const prelude = (
  name: string,
  binding: number
) => `@group(0) @binding(${binding}) var ${textureName(name)}: texture_2d<f32>;
fn ${name}_size_() -> vec2f { return vec2f(textureDimensions(${textureName(name)})); }
fn ${name}_tex(p: vec2f) -> vec4f { return textureSampleLevel(${textureName(name)}, smp, p, 0.0); }
fn ${name}_texOff(o: vec2f) -> vec4f { return ${name}_tex(g_pos + o / ${name}_size_()); }
`

const DEFINE = /^#define\s+(\w+)(?:\(([^)]*)\))?\s+(\S.*)$/

/** GLSL expression syntax to WGSL; the shaders use a tiny subset. */
function convertCode(code: string): string {
  return code
    .replace(/vec4 hook\(\)/, 'fn hook() -> vec4f')
    .replace(/^(\s*)(vec4|vec2|ivec2|float)\s+(\w+)\s*=/, '$1var $3 =')
    .replace(/\bmat4\(/g, 'mat4x4f(')
    .replace(/\bivec2\(/g, 'vec2i(')
    .replace(/\bvec([234])\(/g, 'vec$1f(')
    .replace(/\b(\w+)_size\b/g, '$1_size_()')
    .replace(/\b(\w+)_pt\b/g, '(vec2f(1.0) / $1_size_())')
    .replace(/\b\w+_pos\b/g, 'g_pos')
}

function convertLine(line: string, constants: ReadonlySet<string>): string {
  const define = DEFINE.exec(line)
  if (define) {
    const [, name, args, expr] = define
    const params = (args ?? '')
      .split(',')
      .filter((p) => p.trim())
      .map((p) => `${p.trim()}: f32`)
      .join(', ')
    // `max(v, 0.0)` only appears in these accessors, where v is a vec4.
    const body = convertCode(expr).replaceAll(', 0.0)', ', vec4f(0.0))')
    return `fn ${name}(${params}) -> vec4f { return ${body}; }`
  }
  let text = line
  for (const name of constants) {
    text = text.replace(new RegExp(String.raw`\b${name}\b`, 'g'), `${name}()`)
  }
  return convertCode(text)
}

/** Leftovers that mean a GLSL construct was not translated. */
const GLSL_LEFTOVER =
  /#define|\bvec[234]\(|\bivec2\(|\bmat4\(|\bfloat\s+\w+\s*=/

/**
 * Builds the WGSL module of one pass: bindings 1.. are the bound textures in
 * first-use order, binding 0 is the linear sampler.
 */
export function hookToWgsl(hook: HookPass): string {
  const binds = [...new Set(hook.binds)]
  const lines = hook.body.split('\n')
  const constants = new Set(
    lines.flatMap((l) => {
      const m = DEFINE.exec(l)
      return m && m[2] === undefined ? m[1] : []
    })
  )
  const body = lines.map((l) => convertLine(l, constants)).join('\n')
  if (GLSL_LEFTOVER.test(body)) {
    throw new Error(`pass "${hook.desc}" has GLSL that WGSL cannot take`)
  }
  return `${HEADER}${binds.map((n, i) => prelude(n, i + 1)).join('')}${body}
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  g_pos = in.uv;
  return hook();
}
`
}
