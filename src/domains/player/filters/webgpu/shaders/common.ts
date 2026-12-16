/**
 * Shared WGSL pieces of the WebGPU backend.
 *
 * @module domains/player/filters/webgpu/shaders/common
 */

/** Uniforms, vertex stage and helpers prefixed to every pass. */
export const WGSL_HEADER = `
struct Params {
  srcSize: vec2f,
  dstSize: vec2f,
  strength: f32,
  pad: f32,
}
@group(0) @binding(0) var<uniform> u: Params;
@group(0) @binding(1) var src: texture_2d<f32>;
@group(0) @binding(2) var smp: sampler;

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

fn ld(base: vec2i, o: vec2i) -> vec3f {
  let s = vec2i(u.srcSize);
  return textureLoad(src, clamp(base + o, vec2i(0), s - vec2i(1)), 0).rgb;
}

fn smp3(uv: vec2f) -> vec3f {
  return textureSampleLevel(src, smp, uv, 0.0).rgb;
}

fn hash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(12.9898, 78.233))) * 43758.5453);
}
`

/** Plain copy, used when no pass is configured. */
export const WGSL_COPY = `
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  return vec4f(smp3(in.uv), 1.0);
}
`
