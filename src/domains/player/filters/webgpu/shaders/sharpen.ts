/**
 * CAS and RCAS fragment stages (WGSL).
 *
 * @module domains/player/filters/webgpu/shaders/sharpen
 */

/** Contrast adaptive sharpening; linear input doubles as a light upscaler. */
export const WGSL_CAS = `
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  let px = 1.0 / u.dstSize;
  let e = smp3(in.uv);
  let b = smp3(in.uv + vec2f(0.0, -px.y));
  let d = smp3(in.uv + vec2f(-px.x, 0.0));
  let f = smp3(in.uv + vec2f(px.x, 0.0));
  let h = smp3(in.uv + vec2f(0.0, px.y));
  let mn = min(min(min(d, e), min(f, b)), h);
  let mx = max(max(max(d, e), max(f, b)), h);
  let amp = sqrt(clamp(min(mn, vec3f(1.0) - mx) / max(mx, vec3f(1e-4)), vec3f(0.0), vec3f(1.0)));
  let peak = -1.0 / mix(8.0, 5.0, u.strength);
  let w = amp * peak;
  let col = (b * w + d * w + f * w + h * w + e) / (vec3f(1.0) + 4.0 * w);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`

/** Robust contrast adaptive sharpening, the FSR 1.0 sharpen stage. */
export const WGSL_RCAS = `
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  let p = vec2i(floor(in.uv * u.srcSize));
  let b = ld(p, vec2i(0, -1));
  let d = ld(p, vec2i(-1, 0));
  let e = ld(p, vec2i(0, 0));
  let f = ld(p, vec2i(1, 0));
  let h = ld(p, vec2i(0, 1));
  let mn = min(min(b, d), min(f, h));
  let mx = max(max(b, d), max(f, h));
  let hitMin = mn / (4.0 * mx + vec3f(1e-5));
  let hitMax = (vec3f(1.0) - mx) / (4.0 * mn - vec3f(4.0 + 1e-5));
  let lobeRgb = max(-hitMin, hitMax);
  let con = exp2(-2.0 * (1.0 - u.strength));
  let lobe = max(-0.1875, min(max(lobeRgb.r, max(lobeRgb.g, lobeRgb.b)), 0.0)) * con;
  let col = (lobe * (b + d + f + h) + e) / (4.0 * lobe + 1.0);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`
