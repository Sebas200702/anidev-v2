/**
 * CAS and RCAS fragment bodies (GLSL ES 3.00).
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
 * @module domains/player/filters/webgl/shaders/sharpen
 */
import { RCAS_LIMIT, RCAS_STOPS_RANGE } from '@player/filters/constants'

/**
 * Contrast adaptive sharpening on the cross neighbourhood. The input is
 * sampled with linear filtering, so it also acts as a light upscaler.
 */
export const CAS_BODY = `
void main() {
  vec2 px = 1.0 / u_dstSize;
  vec3 e = texture(u_src, v_uv).rgb;
  vec3 b = texture(u_src, v_uv + vec2(0.0, -px.y)).rgb;
  vec3 d = texture(u_src, v_uv + vec2(-px.x, 0.0)).rgb;
  vec3 f = texture(u_src, v_uv + vec2(px.x, 0.0)).rgb;
  vec3 h = texture(u_src, v_uv + vec2(0.0, px.y)).rgb;
  vec3 mn = min(min(min(d, e), min(f, b)), h);
  vec3 mx = max(max(max(d, e), max(f, b)), h);
  vec3 amp = sqrt(clamp(min(mn, 1.0 - mx) / max(mx, vec3(1e-4)), 0.0, 1.0));
  float peak = -1.0 / mix(8.0, 5.0, u_strength);
  vec3 w = amp * peak;
  vec3 col = (b * w + d * w + f * w + h * w + e) / (1.0 + 4.0 * w);
  o_color = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`

/**
 * Robust contrast adaptive sharpening, the FSR 1.0 sharpen stage.
 *
 * Port of `FsrRcasF` from AMD FidelityFX FSR 1.0 (ffx_fsr1.h v1.20210629,
 * MIT, Copyright (c) 2021 Advanced Micro Devices, Inc.): the limiter looks at
 * the ring and the centre pixel, `FSR_RCAS_LIMIT` is `0.25 - 1/16` and the
 * sharpness is in stops (`exp2(-stops)`). The optional noise term
 * (`FSR_RCAS_DENOISE`) stays off, as in the default sample. Only deviation:
 * the divisions are guarded against a zero denominator.
 */
export const RCAS_BODY = `
void main() {
  ivec2 p = ivec2(floor(v_uv * u_srcSize));
  vec3 b = tex(p, ivec2(0, -1));
  vec3 d = tex(p, ivec2(-1, 0));
  vec3 e = tex(p, ivec2(0, 0));
  vec3 f = tex(p, ivec2(1, 0));
  vec3 h = tex(p, ivec2(0, 1));
  vec3 mn4 = min(min(b, d), min(f, h));
  vec3 mx4 = max(max(b, d), max(f, h));
  vec3 hitMin = min(mn4, e) / (4.0 * max(mx4, vec3(1e-6)));
  vec3 hitMax = (1.0 - max(mx4, e)) / min(4.0 * mn4 - 4.0, vec3(-1e-6));
  vec3 lobeRgb = max(-hitMin, hitMax);
  float stops = (1.0 - u_strength) * ${RCAS_STOPS_RANGE.toFixed(1)};
  float lobe = max(-${RCAS_LIMIT}, min(max(lobeRgb.r, max(lobeRgb.g, lobeRgb.b)), 0.0)) * exp2(-stops);
  vec3 col = (lobe * (b + d + f + h) + e) / (4.0 * lobe + 1.0);
  o_color = vec4(col, 1.0);
}
`
