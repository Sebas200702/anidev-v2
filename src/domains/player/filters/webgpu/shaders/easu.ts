/**
 * FSR 1.0 EASU fragment stage (WGSL), same algorithm as the WebGL2 port.
 *
 * Based on AMD FidelityFX Super Resolution 1.0 (`ffx_fsr1.h` v1.20210629,
 * https://github.com/GPUOpen-Effects/FidelityFX-FSR), MIT License,
 * Copyright (c) 2021 Advanced Micro Devices, Inc. All rights reserved.
 * Permission is hereby granted, free of charge, to any person obtaining a
 * copy of this software and associated documentation files (the "Software"),
 * to deal in the Software without restriction, including without limitation
 * the rights to use, copy, modify, merge, publish, distribute, sublicense,
 * and/or sell copies of the Software, subject to the following conditions:
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software. THE SOFTWARE IS
 * PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.
 *
 * @module domains/player/filters/webgpu/shaders/easu
 */
export const WGSL_EASU = `
fn luma(c: vec3f) -> f32 { return c.b * 0.5 + (c.r * 0.5 + c.g); }

fn setDir(w: f32, lA: f32, lB: f32, lC: f32, lD: f32, lE: f32) -> vec3f {
  var lenX = max(abs(lD - lC), abs(lC - lB));
  lenX = select(0.0, 1.0 / max(lenX, 1e-8), lenX > 0.0);
  let dirX = lD - lB;
  lenX = clamp(abs(dirX) * lenX, 0.0, 1.0);
  var lenY = max(abs(lE - lC), abs(lC - lA));
  lenY = select(0.0, 1.0 / max(lenY, 1e-8), lenY > 0.0);
  let dirY = lE - lA;
  lenY = clamp(abs(dirY) * lenY, 0.0, 1.0);
  return vec3f(dirX * w, dirY * w, (lenX * lenX + lenY * lenY) * w);
}

fn addTap(off: vec2f, dir: vec2f, len: vec2f, lob: f32, clp: f32, c: vec3f) -> vec4f {
  var v = vec2f(off.x * dir.x + off.y * dir.y, off.x * -dir.y + off.y * dir.x);
  v = v * len;
  let d2 = min(dot(v, v), clp);
  var wB = 2.0 / 5.0 * d2 - 1.0;
  var wA = lob * d2 - 1.0;
  wB = wB * wB;
  wA = wA * wA;
  wB = 25.0 / 16.0 * wB - (25.0 / 16.0 - 1.0);
  let w = wB * wA;
  return vec4f(c * w, w);
}

@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  var pp = in.uv * u.srcSize - 0.5;
  let p = vec2i(floor(pp));
  pp = pp - floor(pp);
  let bC = ld(p, vec2i(0, -1)); let cC = ld(p, vec2i(1, -1));
  let eC = ld(p, vec2i(-1, 0)); let fC = ld(p, vec2i(0, 0));
  let gC = ld(p, vec2i(1, 0)); let hC = ld(p, vec2i(2, 0));
  let iC = ld(p, vec2i(-1, 1)); let jC = ld(p, vec2i(0, 1));
  let kC = ld(p, vec2i(1, 1)); let lC = ld(p, vec2i(2, 1));
  let nC = ld(p, vec2i(0, 2)); let oC = ld(p, vec2i(1, 2));
  let bL = luma(bC); let cL = luma(cC); let eL = luma(eC); let fL = luma(fC);
  let gL = luma(gC); let hL = luma(hC); let iL = luma(iC); let jL = luma(jC);
  let kL = luma(kC); let lL = luma(lC); let nL = luma(nC); let oL = luma(oC);
  let wS = (1.0 - pp.x) * (1.0 - pp.y);
  let wT = pp.x * (1.0 - pp.y);
  let wU = (1.0 - pp.x) * pp.y;
  let wV = pp.x * pp.y;
  let acc = setDir(wS, bL, eL, fL, gL, jL) + setDir(wT, cL, fL, gL, hL, kL)
          + setDir(wU, fL, iL, jL, kL, nL) + setDir(wV, gL, jL, kL, lL, oL);
  var dir = acc.xy;
  var len = acc.z;
  let dir2 = dir * dir;
  var dirR = dir2.x + dir2.y;
  let zro = dirR < 1.0 / 32768.0;
  dirR = select(inverseSqrt(max(dirR, 1e-8)), 1.0, zro);
  dir = vec2f(select(dir.x, 1.0, zro), dir.y) * dirR;
  len = len * 0.5;
  len = len * len;
  let stretch = (dir.x * dir.x + dir.y * dir.y) / max(abs(dir.x), abs(dir.y));
  let len2 = vec2f(1.0 + (stretch - 1.0) * len, 1.0 - 0.5 * len);
  let lob = 0.5 + ((1.0 / 4.0 - 0.04) - 0.5) * len;
  let clp = 1.0 / lob;
  var t = addTap(vec2f(0.0, -1.0) - pp, dir, len2, lob, clp, bC);
  t += addTap(vec2f(1.0, -1.0) - pp, dir, len2, lob, clp, cC);
  t += addTap(vec2f(-1.0, 0.0) - pp, dir, len2, lob, clp, eC);
  t += addTap(vec2f(0.0, 0.0) - pp, dir, len2, lob, clp, fC);
  t += addTap(vec2f(1.0, 0.0) - pp, dir, len2, lob, clp, gC);
  t += addTap(vec2f(2.0, 0.0) - pp, dir, len2, lob, clp, hC);
  t += addTap(vec2f(-1.0, 1.0) - pp, dir, len2, lob, clp, iC);
  t += addTap(vec2f(0.0, 1.0) - pp, dir, len2, lob, clp, jC);
  t += addTap(vec2f(1.0, 1.0) - pp, dir, len2, lob, clp, kC);
  t += addTap(vec2f(2.0, 1.0) - pp, dir, len2, lob, clp, lC);
  t += addTap(vec2f(0.0, 2.0) - pp, dir, len2, lob, clp, nC);
  t += addTap(vec2f(1.0, 2.0) - pp, dir, len2, lob, clp, oC);
  let mn = min(min(fC, gC), min(jC, kC));
  let mx = max(max(fC, gC), max(jC, kC));
  return vec4f(clamp(t.rgb / t.a, mn, mx), 1.0);
}
`
