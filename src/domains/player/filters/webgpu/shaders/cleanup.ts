/**
 * Deblock and spatial denoise fragment stages (WGSL).
 *
 * @module domains/player/filters/webgpu/shaders/cleanup
 */

/** Smooths 8x8 block borders when the step is small. */
export const WGSL_DEBLOCK = `
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  let p = vec2i(floor(in.uv * u.srcSize));
  let c = ld(p, vec2i(0));
  let thr = mix(0.02, 0.1, u.strength);
  var acc = c;
  var n = 1.0;
  let m = p & vec2i(7);
  if (m.x == 0 || m.x == 7) {
    let s = ld(p, vec2i(select(1, -1, m.x == 0), 0));
    if (length(s - c) < thr) { acc += s; n += 1.0; }
  }
  if (m.y == 0 || m.y == 7) {
    let s = ld(p, vec2i(0, select(1, -1, m.y == 0)));
    if (length(s - c) < thr) { acc += s; n += 1.0; }
  }
  return vec4f(acc / n, 1.0);
}
`

/** Edge-preserving 5x5 bilateral filter. */
export const WGSL_DENOISE = `
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  let p = vec2i(floor(in.uv * u.srcSize));
  let c = ld(p, vec2i(0));
  let sr = mix(0.02, 0.12, u.strength);
  var sum = c;
  var wsum = 1.0;
  for (var y = -2; y <= 2; y++) {
    for (var x = -2; x <= 2; x++) {
      if (x == 0 && y == 0) { continue; }
      let s = ld(p, vec2i(x, y));
      let d = length(s - c);
      let w = exp(-(d * d) / (2.0 * sr * sr)) * exp(-f32(x * x + y * y) / 4.0);
      sum += s * w;
      wsum += w;
    }
  }
  return vec4f(sum / wsum, 1.0);
}
`
