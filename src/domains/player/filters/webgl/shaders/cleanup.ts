/**
 * Deblock and spatial denoise fragment bodies (GLSL ES 3.00).
 *
 * @module domains/player/filters/webgl/shaders/cleanup
 */

/** Smooths 8x8 block borders when the step is small (compression blocks). */
export const DEBLOCK_BODY = `
void main() {
  ivec2 p = ivec2(floor(v_uv * u_srcSize));
  vec3 c = tex(p, ivec2(0));
  float thr = mix(0.02, 0.1, u_strength);
  vec3 acc = c;
  float n = 1.0;
  ivec2 m = p & 7;
  if (m.x == 0 || m.x == 7) {
    vec3 s = tex(p, ivec2(m.x == 0 ? -1 : 1, 0));
    if (length(s - c) < thr) { acc += s; n += 1.0; }
  }
  if (m.y == 0 || m.y == 7) {
    vec3 s = tex(p, ivec2(0, m.y == 0 ? -1 : 1));
    if (length(s - c) < thr) { acc += s; n += 1.0; }
  }
  o_color = vec4(acc / n, 1.0);
}
`

/** Edge-preserving 5x5 bilateral filter; keeps lines, removes mosquito noise. */
export const DENOISE_BODY = `
void main() {
  ivec2 p = ivec2(floor(v_uv * u_srcSize));
  vec3 c = tex(p, ivec2(0));
  float sr = mix(0.02, 0.12, u_strength);
  vec3 sum = c;
  float wsum = 1.0;
  for (int y = -2; y <= 2; y++) {
    for (int x = -2; x <= 2; x++) {
      if (x == 0 && y == 0) continue;
      vec3 s = tex(p, ivec2(x, y));
      float d = length(s - c);
      float w = exp(-(d * d) / (2.0 * sr * sr)) * exp(-float(x * x + y * y) / 4.0);
      sum += s * w;
      wsum += w;
    }
  }
  o_color = vec4(sum / wsum, 1.0);
}
`
