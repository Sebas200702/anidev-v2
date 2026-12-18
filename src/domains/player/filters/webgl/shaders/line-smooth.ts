/**
 * Line smoothing fragment stage (GLSL).
 *
 * @module domains/player/filters/webgl/shaders/line-smooth
 * @remarks
 * Averages each edge pixel along the direction of its line, so stair steps
 * and wobbles go away while the line stays as narrow as it was. The direction
 * comes from the structure tensor of the 3x3 neighbourhood; corners and flat
 * areas, which have no single direction, are left alone.
 */

export const LINE_SMOOTH_BODY = `
vec3 at(vec2 p) { return texture(u_src, p).rgb; }
void main() {
  ivec2 p = ivec2(floor(v_uv * u_srcSize));
  float l[25];
  for (int i = 0; i < 25; i++) {
    l[i] = dot(tex(p, ivec2(i % 5 - 2, i / 5 - 2)), vec3(0.299, 0.587, 0.114));
  }
  vec3 t = vec3(0.0);
  for (int y = 1; y <= 3; y++) {
    for (int x = 1; x <= 3; x++) {
      int k = y * 5 + x;
      vec2 g = vec2(l[k + 1] - l[k - 1], l[k + 5] - l[k - 5]);
      float w = float((2 - abs(x - 2)) * (2 - abs(y - 2)));
      t += vec3(g.x * g.x, g.y * g.y, g.x * g.y) * w;
    }
  }
  t /= 16.0;
  vec3 c = tex(p, ivec2(0));
  float energy = t.x + t.y;
  float split = length(vec2(t.x - t.y, 2.0 * t.z));
  float coherence = split / max(energy, 1e-6);
  float amount = u_strength * coherence * coherence * smoothstep(0.0004, 0.004, energy);
  o_color = vec4(c, 1.0);
  if (amount < 0.01) return;
  float angle = 0.5 * atan(2.0 * t.z, t.x - t.y);
  vec2 along = vec2(-sin(angle), cos(angle)) / u_srcSize;
  vec3 sum = c * 0.28
    + (at(v_uv + along) + at(v_uv - along)) * 0.22
    + (at(v_uv + along * 2.0) + at(v_uv - along * 2.0)) * 0.10
    + (at(v_uv + along * 3.0) + at(v_uv - along * 3.0)) * 0.04;
  o_color = vec4(mix(c, sum, amount), 1.0);
}
`
