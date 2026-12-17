/**
 * Line smoothing fragment stage (WGSL).
 *
 * @module domains/player/filters/webgpu/shaders/line-smooth
 * @remarks
 * Averages each edge pixel along the direction of its line, so stair steps
 * and wobbles go away while the line stays as narrow as it was. The direction
 * comes from the structure tensor of the 3x3 neighbourhood; corners and flat
 * areas, which have no single direction, are left alone.
 */

export const WGSL_LINE_SMOOTH = `
fn lum(p: vec2i, o: vec2i) -> f32 { return dot(ld(p, o), vec3f(0.299, 0.587, 0.114)); }
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  let p = vec2i(floor(in.uv * u.srcSize));
  var l: array<f32, 25>;
  for (var i = 0; i < 25; i++) { l[i] = lum(p, vec2i(i % 5 - 2, i / 5 - 2)); }
  var t = vec3f(0.0);
  for (var y = 1; y <= 3; y++) {
    for (var x = 1; x <= 3; x++) {
      let k = y * 5 + x;
      let g = vec2f(l[k + 1] - l[k - 1], l[k + 5] - l[k - 5]);
      let w = f32((2 - abs(x - 2)) * (2 - abs(y - 2)));
      t += vec3f(g.x * g.x, g.y * g.y, g.x * g.y) * w;
    }
  }
  t /= 16.0;
  let c = ld(p, vec2i(0));
  let energy = t.x + t.y;
  let split = length(vec2f(t.x - t.y, 2.0 * t.z));
  let coherence = split / max(energy, 1e-6);
  let amount = u.strength * coherence * coherence * smoothstep(0.0004, 0.004, energy);
  if (amount < 0.01) { return vec4f(c, 1.0); }
  let angle = 0.5 * atan2(2.0 * t.z, t.x - t.y);
  let along = vec2f(-sin(angle), cos(angle)) / u.srcSize;
  let sum = c * 0.28
    + (smp3(in.uv + along) + smp3(in.uv - along)) * 0.22
    + (smp3(in.uv + along * 2.0) + smp3(in.uv - along * 2.0)) * 0.10
    + (smp3(in.uv + along * 3.0) + smp3(in.uv - along * 3.0)) * 0.04;
  return vec4f(mix(c, sum, amount), 1.0);
}
`
