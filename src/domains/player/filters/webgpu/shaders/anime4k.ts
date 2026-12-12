/**
 * Anime4K Light and Quality passes (WGSL).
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
 * @module domains/player/filters/webgpu/shaders/anime4k
 * @remarks Mirror of the GLSL version in `webgl/shaders/anime4k`; keep both
 * in sync.
 */

const restore = (radius: number, range: number) => `
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  let p = vec2i(floor(in.uv * u.srcSize));
  let c = ld(p, vec2i(0));
  let sr = ${range.toFixed(3)};
  var sum = c;
  var wsum = 1.0;
  for (var y = -${radius}; y <= ${radius}; y++) {
    for (var x = -${radius}; x <= ${radius}; x++) {
      if (x == 0 && y == 0) { continue; }
      let s = ld(p, vec2i(x, y));
      let d = length(s - c);
      let w = exp(-(d * d) / (2.0 * sr * sr)) * exp(-f32(x * x + y * y) / 2.0);
      sum += s * w;
      wsum += w;
    }
  }
  return vec4f(sum / wsum, 1.0);
}
`

const PUSH = `
fn lum(c: vec3f) -> f32 { return dot(c, vec3f(0.299, 0.587, 0.114)); }
fn lumAt(uv: vec2f) -> f32 { return lum(smp3(uv)); }
fn push(uv: vec2f, radius: f32) -> vec3f {
  let px = radius / u.srcSize;
  let tl = lumAt(uv + vec2f(-px.x, -px.y));
  let t = lumAt(uv + vec2f(0.0, -px.y));
  let tr = lumAt(uv + vec2f(px.x, -px.y));
  let l = lumAt(uv + vec2f(-px.x, 0.0));
  let r = lumAt(uv + vec2f(px.x, 0.0));
  let bl = lumAt(uv + vec2f(-px.x, px.y));
  let b = lumAt(uv + vec2f(0.0, px.y));
  let br = lumAt(uv + vec2f(px.x, px.y));
  let g = vec2f((tr + 2.0 * r + br) - (tl + 2.0 * l + bl),
                (bl + 2.0 * b + br) - (tl + 2.0 * t + tr));
  let c = smp3(uv);
  let m = length(g);
  if (m < 1e-4) { return c; }
  let stp = g / m * px * 0.5;
  let a = smp3(uv + stp);
  let d = smp3(uv - stp);
  let la = lum(a);
  let ld2 = lum(d);
  let lc = lum(c);
  let valley = la + ld2 - 2.0 * lc > 0.0;
  var pick = select(select(d, a, la > ld2), select(d, a, la < ld2), valley);
  if (select(lc > lum(pick), lc < lum(pick), valley)) { pick = c; }
  return mix(c, pick, clamp(m * 4.0, 0.0, 1.0) * 0.5 * u.strength);
}
fn clampLocal(v: vec3f, uv: vec2f) -> vec3f {
  let px = 1.0 / u.srcSize;
  var lo = vec3f(1.0);
  var hi = vec3f(0.0);
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let s = smp3(uv + vec2f(f32(x), f32(y)) * px);
      lo = min(lo, s);
      hi = max(hi, s);
    }
  }
  return clamp(v, lo, hi);
}
`

/** Restore stage of Anime4K Light (3x3). */
export const WGSL_A4K_RESTORE = restore(1, 0.05)

/** Restore stage of Anime4K Quality (5x5, wider range). */
export const WGSL_A4K_RESTORE_QUALITY = restore(2, 0.08)

/** Upscale stage of Anime4K Light: one push, anti-ringing clamp. */
export const WGSL_A4K_UPSCALE = `${PUSH}
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  return vec4f(clampLocal(push(in.uv, 1.0), in.uv), 1.0);
}
`

/** Upscale stage of Anime4K Quality: two radii blended, anti-ringing clamp. */
export const WGSL_A4K_UPSCALE_QUALITY = `${PUSH}
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  let v = mix(push(in.uv, 1.0), push(in.uv, 2.0), 0.35);
  return vec4f(clampLocal(v, in.uv), 1.0);
}
`
