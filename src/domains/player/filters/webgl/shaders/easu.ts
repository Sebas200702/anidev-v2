/**
 * FSR 1.0 EASU (edge adaptive spatial upsampling) fragment body.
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
 * @module domains/player/filters/webgl/shaders/easu
 * @remarks Port of the 12-tap algorithm of AMD FidelityFX FSR 1.0 to GLSL ES
 * 3.00: gradient direction and length from four bilinear footprints, then a
 * direction-stretched, length-adaptive Lanczos-like kernel.
 */
export const EASU_BODY = `
float luma(vec3 c) { return c.b * 0.5 + (c.r * 0.5 + c.g); }

void setDir(inout vec2 dir, inout float len, vec2 pp,
            bool biS, bool biT, bool biU, bool biV,
            float lA, float lB, float lC, float lD, float lE) {
  float w = 0.0;
  if (biS) w = (1.0 - pp.x) * (1.0 - pp.y);
  if (biT) w = pp.x * (1.0 - pp.y);
  if (biU) w = (1.0 - pp.x) * pp.y;
  if (biV) w = pp.x * pp.y;
  float lenX = max(abs(lD - lC), abs(lC - lB));
  lenX = lenX > 0.0 ? 1.0 / lenX : 0.0;
  float dirX = lD - lB;
  dir.x += dirX * w;
  lenX = clamp(abs(dirX) * lenX, 0.0, 1.0);
  len += lenX * lenX * w;
  float lenY = max(abs(lE - lC), abs(lC - lA));
  lenY = lenY > 0.0 ? 1.0 / lenY : 0.0;
  float dirY = lE - lA;
  dir.y += dirY * w;
  lenY = clamp(abs(dirY) * lenY, 0.0, 1.0);
  len += lenY * lenY * w;
}

void addTap(inout vec3 aC, inout float aW, vec2 off, vec2 dir, vec2 len,
            float lob, float clp, vec3 c) {
  vec2 v = vec2(off.x * dir.x + off.y * dir.y, off.x * -dir.y + off.y * dir.x);
  v *= len;
  float d2 = min(dot(v, v), clp);
  float wB = 2.0 / 5.0 * d2 - 1.0;
  float wA = lob * d2 - 1.0;
  wB *= wB;
  wA *= wA;
  wB = 25.0 / 16.0 * wB - (25.0 / 16.0 - 1.0);
  float w = wB * wA;
  aC += c * w;
  aW += w;
}

void main() {
  vec2 pp = v_uv * u_srcSize - 0.5;
  ivec2 p = ivec2(floor(pp));
  pp -= floor(pp);
  vec3 bC = tex(p, ivec2(0, -1)), cC = tex(p, ivec2(1, -1));
  vec3 eC = tex(p, ivec2(-1, 0)), fC = tex(p, ivec2(0, 0));
  vec3 gC = tex(p, ivec2(1, 0)), hC = tex(p, ivec2(2, 0));
  vec3 iC = tex(p, ivec2(-1, 1)), jC = tex(p, ivec2(0, 1));
  vec3 kC = tex(p, ivec2(1, 1)), lC = tex(p, ivec2(2, 1));
  vec3 nC = tex(p, ivec2(0, 2)), oC = tex(p, ivec2(1, 2));
  float bL = luma(bC), cL = luma(cC), eL = luma(eC), fL = luma(fC);
  float gL = luma(gC), hL = luma(hC), iL = luma(iC), jL = luma(jC);
  float kL = luma(kC), lL = luma(lC), nL = luma(nC), oL = luma(oC);
  vec2 dir = vec2(0.0);
  float len = 0.0;
  setDir(dir, len, pp, true, false, false, false, bL, eL, fL, gL, jL);
  setDir(dir, len, pp, false, true, false, false, cL, fL, gL, hL, kL);
  setDir(dir, len, pp, false, false, true, false, fL, iL, jL, kL, nL);
  setDir(dir, len, pp, false, false, false, true, gL, jL, kL, lL, oL);
  vec2 dir2 = dir * dir;
  float dirR = dir2.x + dir2.y;
  bool zro = dirR < 1.0 / 32768.0;
  dirR = zro ? 1.0 : inversesqrt(dirR);
  dir.x = zro ? 1.0 : dir.x;
  dir *= dirR;
  len = len * 0.5;
  len *= len;
  float stretch = (dir.x * dir.x + dir.y * dir.y) / max(abs(dir.x), abs(dir.y));
  vec2 len2 = vec2(1.0 + (stretch - 1.0) * len, 1.0 - 0.5 * len);
  float lob = 0.5 + ((1.0 / 4.0 - 0.04) - 0.5) * len;
  float clp = 1.0 / lob;
  vec3 aC = vec3(0.0);
  float aW = 0.0;
  addTap(aC, aW, vec2(0.0, -1.0) - pp, dir, len2, lob, clp, bC);
  addTap(aC, aW, vec2(1.0, -1.0) - pp, dir, len2, lob, clp, cC);
  addTap(aC, aW, vec2(-1.0, 0.0) - pp, dir, len2, lob, clp, eC);
  addTap(aC, aW, vec2(0.0, 0.0) - pp, dir, len2, lob, clp, fC);
  addTap(aC, aW, vec2(1.0, 0.0) - pp, dir, len2, lob, clp, gC);
  addTap(aC, aW, vec2(2.0, 0.0) - pp, dir, len2, lob, clp, hC);
  addTap(aC, aW, vec2(-1.0, 1.0) - pp, dir, len2, lob, clp, iC);
  addTap(aC, aW, vec2(0.0, 1.0) - pp, dir, len2, lob, clp, jC);
  addTap(aC, aW, vec2(1.0, 1.0) - pp, dir, len2, lob, clp, kC);
  addTap(aC, aW, vec2(2.0, 1.0) - pp, dir, len2, lob, clp, lC);
  addTap(aC, aW, vec2(0.0, 2.0) - pp, dir, len2, lob, clp, nC);
  addTap(aC, aW, vec2(1.0, 2.0) - pp, dir, len2, lob, clp, oC);
  vec3 mn = min(min(fC, gC), min(jC, kC));
  vec3 mx = max(max(fC, gC), max(jC, kC));
  o_color = vec4(clamp(aC / aW, mn, mx), 1.0);
}
`
