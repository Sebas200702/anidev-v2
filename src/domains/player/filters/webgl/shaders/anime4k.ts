/**
 * Anime4K Light and Quality passes (GLSL ES 3.00).
 *
 * Based on the algorithms of Anime4K by bloc97 (https://github.com/bloc97/Anime4K),
 * MIT License, Copyright (c) 2019-2021 bloc97. Permission is hereby granted,
 * free of charge, to any person obtaining a copy of the software and
 * associated documentation files, to deal in the software without restriction,
 * including without limitation the rights to use, copy, modify, merge,
 * publish, distribute, sublicense, and/or sell copies, subject to the
 * following conditions: the above copyright notice and this permission notice
 * shall be included in all copies or substantial portions of the software.
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
 *
 * @module domains/player/filters/webgl/shaders/anime4k
 * @remarks This is a non-CNN reimplementation of the Restore (edge-aware
 * smoothing) and Upscale (push along the luma gradient, anti-ringing clamp)
 * stages, not a port of the CNN weights. Both backends must stay in sync.
 */

/** Edge-aware restore at source scale; radius 1 is Light, 2 is Quality. */
const restore = (radius: number, range: number) => `
void main() {
  ivec2 p = ivec2(floor(v_uv * u_srcSize));
  vec3 c = tex(p, ivec2(0));
  float sr = ${range.toFixed(3)};
  vec3 sum = c;
  float wsum = 1.0;
  for (int y = -${radius}; y <= ${radius}; y++) {
    for (int x = -${radius}; x <= ${radius}; x++) {
      if (x == 0 && y == 0) continue;
      vec3 s = tex(p, ivec2(x, y));
      float d = length(s - c);
      float w = exp(-(d * d) / (2.0 * sr * sr)) * exp(-float(x * x + y * y) / 2.0);
      sum += s * w;
      wsum += w;
    }
  }
  o_color = vec4(sum / wsum, 1.0);
}
`

const PUSH = `
float lum(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
float lumAt(vec2 uv) { return lum(texture(u_src, uv).rgb); }
vec3 push(vec2 uv, float radius) {
  vec2 px = radius / u_srcSize;
  float tl = lumAt(uv + vec2(-px.x, -px.y)), t = lumAt(uv + vec2(0.0, -px.y));
  float tr = lumAt(uv + vec2(px.x, -px.y)), l = lumAt(uv + vec2(-px.x, 0.0));
  float r = lumAt(uv + vec2(px.x, 0.0)), bl = lumAt(uv + vec2(-px.x, px.y));
  float b = lumAt(uv + vec2(0.0, px.y)), br = lumAt(uv + vec2(px.x, px.y));
  vec2 g = vec2((tr + 2.0 * r + br) - (tl + 2.0 * l + bl),
                (bl + 2.0 * b + br) - (tl + 2.0 * t + tr));
  vec3 c = texture(u_src, uv).rgb;
  float m = length(g);
  if (m < 1e-4) return c;
  vec2 stp = g / m * px * 0.5;
  vec3 a = texture(u_src, uv + stp).rgb;
  vec3 d = texture(u_src, uv - stp).rgb;
  float la = lum(a), ld = lum(d), lc = lum(c);
  bool valley = la + ld - 2.0 * lc > 0.0;
  vec3 pick = valley ? (la < ld ? a : d) : (la > ld ? a : d);
  if (valley ? lc < lum(pick) : lc > lum(pick)) pick = c;
  return mix(c, pick, clamp(m * 4.0, 0.0, 1.0) * 0.5 * u_strength);
}
vec3 clampLocal(vec3 v, vec2 uv) {
  vec2 px = 1.0 / u_srcSize;
  vec3 lo = vec3(1.0), hi = vec3(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec3 s = texture(u_src, uv + vec2(float(x), float(y)) * px).rgb;
      lo = min(lo, s);
      hi = max(hi, s);
    }
  }
  return clamp(v, lo, hi);
}
`

/** Restore stage of Anime4K Light (3x3). */
export const A4K_RESTORE_BODY = restore(1, 0.05)

/** Restore stage of Anime4K Quality (5x5, wider range). */
export const A4K_RESTORE_QUALITY_BODY = restore(2, 0.08)

/** Upscale stage of Anime4K Light: one push, anti-ringing clamp. */
export const A4K_UPSCALE_BODY = `${PUSH}
void main() {
  o_color = vec4(clampLocal(push(v_uv, 1.0), v_uv), 1.0);
}
`

/** Upscale stage of Anime4K Quality: two radii blended, anti-ringing clamp. */
export const A4K_UPSCALE_QUALITY_BODY = `${PUSH}
void main() {
  vec3 v = mix(push(v_uv, 1.0), push(v_uv, 2.0), 0.35);
  o_color = vec4(clampLocal(v, v_uv), 1.0);
}
`
