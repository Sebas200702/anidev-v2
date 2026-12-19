/**
 * CAS and RCAS fragment stages (WGSL).
 *
 * The RCAS stage is based on AMD FidelityFX Super Resolution 1.0 (`ffx_fsr1.h` v1.20210629,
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
 * @module domains/player/filters/webgpu/shaders/sharpen
 */
import { RCAS_LIMIT, RCAS_STOPS_RANGE } from '@player/filters/constants'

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

/**
 * Robust contrast adaptive sharpening, the FSR 1.0 sharpen stage; same port
 * of AMD `FsrRcasF` (MIT, Copyright (c) 2021 Advanced Micro Devices, Inc.) as
 * the GLSL one.
 */
export const WGSL_RCAS = `
@fragment
fn fs(in: VOut) -> @location(0) vec4f {
  let p = vec2i(floor(in.uv * u.srcSize));
  let b = ld(p, vec2i(0, -1));
  let d = ld(p, vec2i(-1, 0));
  let e = ld(p, vec2i(0, 0));
  let f = ld(p, vec2i(1, 0));
  let h = ld(p, vec2i(0, 1));
  let mn4 = min(min(b, d), min(f, h));
  let mx4 = max(max(b, d), max(f, h));
  let hitMin = min(mn4, e) / (4.0 * max(mx4, vec3f(1e-6)));
  let hitMax = (vec3f(1.0) - max(mx4, e)) / min(4.0 * mn4 - vec3f(4.0), vec3f(-1e-6));
  let lobeRgb = max(-hitMin, hitMax);
  let stops = (1.0 - u.strength) * ${RCAS_STOPS_RANGE.toFixed(1)};
  let lobe = max(-${RCAS_LIMIT}, min(max(lobeRgb.r, max(lobeRgb.g, lobeRgb.b)), 0.0)) * exp2(-stops);
  let col = (lobe * (b + d + f + h) + e) / (4.0 * lobe + 1.0);
  return vec4f(col, 1.0);
}
`
