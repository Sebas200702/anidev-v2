/**
 * Deband fragment stage with a final dither (WGSL).
 *
 * @module domains/player/filters/webgpu/shaders/deband
 */

/** Same algorithm as the WebGL2 deband pass. */
export const WGSL_DEBAND = `
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  let px = 1.0 / u.srcSize;
  let seed = in.uv * u.srcSize;
  let c = smp3(in.uv);
  let thr = mix(0.004, 0.03, u.strength);
  let rad = mix(4.0, 16.0, u.strength);
  let ang = hash(seed) * 6.2831853;
  var sum = vec3f(0.0);
  var maxDiff = 0.0;
  for (var i = 0; i < 4; i++) {
    let a = ang + f32(i) * 1.5707963;
    let r = rad * (0.5 + 0.5 * hash(seed + f32(i) * 7.31));
    let o = vec2f(cos(a), sin(a)) * r * px;
    let s1 = smp3(in.uv + o);
    let s2 = smp3(in.uv - o);
    sum += s1 + s2;
    maxDiff = max(maxDiff, max(length(s1 - c), length(s2 - c)));
  }
  let avg = sum / 8.0;
  var col = select(c, mix(c, avg, 0.85), maxDiff < thr * 1.7320508);
  col += (hash(in.pos.xy) - 0.5) * (1.5 / 255.0);
  return vec4f(clamp(col, vec3f(0.0), vec3f(1.0)), 1.0);
}
`
