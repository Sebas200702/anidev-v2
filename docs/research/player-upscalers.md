# Player upscalers: real Anime4K and real FSR 1.0

Date: 2026-12-12. Scope: replace the non-CNN "Anime4K" passes of the filter pipeline
(`src/domains/player/filters`) with the real Anime4K CNN shaders, and check the FSR 1.0 passes
against AMD's source. Companion to section 4 of `unified-media-player.md`.

## 1. Anime4K (bloc97)

Source: <https://github.com/bloc97/Anime4K>, MIT, Copyright (c) 2019-2021 bloc97. Tag `v4.0.1`
(`4029bf70`); the four files we need are byte-identical on `master` (`7684e958`). The `glsl/`
folder holds mpv user shaders; the trained CNN weights are inlined as `mat4` constants.

Relevant files (verified by download):

| File                                         | Net                                 | Size (bytes) |
| -------------------------------------------- | ----------------------------------- | ------------ |
| `glsl/Restore/Anime4K_Restore_CNN_S.glsl`    | v4.0, 3 conv + residual             | 17 136       |
| `glsl/Restore/Anime4K_Restore_CNN_M.glsl`    | v4.0, 7 conv + 1x1 + residual       | 35 916       |
| `glsl/Upscale/Anime4K_Upscale_CNN_x2_S.glsl` | v3.2, 4 conv + depth-to-space       | 18 638       |
| `glsl/Upscale/Anime4K_Upscale_CNN_x2_M.glsl` | v3.2, 7 conv + 1x1 + depth-to-space | 37 685       |

Also in the repo: sizes L, VL, UL (Restore and Upscale), `Restore_CNN_Soft_*`, GAN variants,
`Clamp_Highlights`, `AutoDownscalePre`, `Denoise_Bilateral_*`, `Upscale_Denoise_CNN_*`.

### Modes

From `md/GLSL_Instructions_Advanced.md`: Mode A = Restore -> Upscale (default, clean sources),
Mode B = Restore_Soft -> Upscale (blurry or ringing sources), Mode C = Upscale (or
Upscale_Denoise) only (noisy or low-resolution sources). A+A, B+B, C+A run a second x2 upscale and
are meant for ratios of x2 or more. The author recommends `Clamp_Highlights` first to reduce
ringing (small cost). The target for 24 fps video is about 41 ms per frame.

### Hook format to render passes

Each `//!DESC ... //!HOOK MAIN` block is one pass.

| Directive                     | Meaning                                                                                            | WebGL2                                                                  | WebGPU                                               |
| ----------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------- |
| `//!HOOK MAIN`                | position in the chain                                                                              | order of the passes                                                     | same                                                 |
| `//!BIND name`                | sample texture `name`; exposes `name_pos`, `name_size`, `name_pt`, `name_tex(p)`, `name_texOff(o)` | `uniform sampler2D` plus `#define`s in a generated prelude              | `texture_2d` binding plus generated helper functions |
| `//!SAVE name`                | write to texture `name` (`MAIN` replaces the image)                                                | framebuffer on an RGBA16F texture, or the plan target for the last pass | `rgba16float` attachment                             |
| `//!WIDTH` / `//!HEIGHT` expr | output size, RPN (`conv2d_tf.w 2 *`)                                                               | `gl.viewport` and texture size                                          | texture size                                         |
| `//!COMPONENTS n`             | channels                                                                                           | always RGBA                                                             | always RGBA                                          |
| `//!WHEN` expr                | run only if true (`OUTPUT.w MAIN.w / 1.200 > ...`: output more than 1.2x the source)               | pass dropped in the plan                                                | same                                                 |
| `vec4 hook()`                 | body, returns the pixel                                                                            | wrapped by `void main() { o_color = hook(); }`                          | wrapped by a `@fragment` function                    |

Everything is a full-screen fragment pass, so no compute shader is needed: a conv layer (4 output
channels, 3x3 taps over 4 or 8 input channels; ReLU is applied by the next layer as `max(x,0)` and
`max(-x,0)`) is one draw. Depth-to-space is a fragment pass that selects channel `i0.y*2+i0.x` of the
half-resolution texture. Intermediate textures hold signed values, so they need half or full float
(`RGBA16F`; WebGL2 must have `EXT_color_buffer_float` or `EXT_color_buffer_half_float` to render
into them; WebGPU supports `rgba16float` attachments in core). The WGSL form is a mechanical
translation: `mat4(...)` is column-major in both (`mat4x4f`), `vec4` becomes `vec4f`,
`max(v, 0.0)` becomes `max(v, vec4f(0.0))`, sampling goes through `textureSampleLevel`. `MAIN` is
sampled with linear filtering; intermediate textures are only read at texel centres.

## 2. Existing web ports

| Project                                                                                           | API / target                                                                                                                                           | Licence            | Maintenance                                                                    | Fit                                                                                                                                                                                                                       |
| ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`anime4k-webgpu`](https://www.npmjs.com/package/anime4k-webgpu) (Anime4KWebBoost/Anime4K-WebGPU) | WebGPU compute shaders; `render({video, canvas, pipelineBuilder})` or pass classes (`CNNx2UL`, `ModeA`...) taking a `GPUDevice` and input `GPUTexture` | MIT (npm metadata) | last release 1.0.0 on 2024-06-07 (a university final project); 3.5 MB unpacked | WebGPU only: no WebGL2 path, no still-image flow, owns the render loop. Using its pass classes would force our passes onto its device and texture formats, and WebGL2 would still need a second implementation. Rejected. |
| [`anime4k`](https://www.npmjs.com/package/anime4k) (hex2f)                                        | WebGL `Anime4K.Scaler(gl)`                                                                                                                             | MIT                | small, about 16 stars                                                          | Port of the original non-CNN algorithm, not the CNN. Not useful.                                                                                                                                                          |
| [`anime4k.js`](https://www.npmjs.com/package/anime4k.js)                                          | WebGL port of the GLSL filter                                                                                                                          | MIT                | v1.1.9 (2026-11)                                                               | Could not confirm it carries the CNN weights; unverified, not used.                                                                                                                                                       |
| [`websr`](https://github.com/sb2702/websr)                                                        | WebGPU, hand-written WGSL CNN (`cnn-2x-s/m/l`)                                                                                                         | MIT                | active                                                                         | WebGPU only, own network format. Not used.                                                                                                                                                                                |
| [Anime4K-WebExtension](https://github.com/chenmozhijin/Anime4K-WebExtension)                      | extension on top of `anime4k-webgpu`                                                                                                                   | see repo           | active                                                                         | Not a library.                                                                                                                                                                                                            |

No maintained WebGL2 port of the real CNN shaders was found. No dependency fits without breaking
the pipeline contract (same pass list on WebGL2 and WebGPU, our canvas, still images), so we port
the original shaders ourselves.

## 3. FSR 1.0 (AMD FidelityFX)

Source of truth: `ffx_fsr1.h` v1.20210629 (GPUOpen FidelityFX-FSR, `ffx-fsr/ffx_fsr1.h`, MIT,
Copyright (c) 2021 Advanced Micro Devices). Compared with the passes this branch had before:

- **EASU: faithful.** Same 12-tap layout (`b c / e f g h / i j k l / n o`), same four-footprint
  `FsrEasuSetF` direction and length accumulation (luma `b*0.5 + (r*0.5 + g)`), the `1/32768`
  zero-direction guard, `len` shaping (`len*0.5`, squared), `stretch`, `len2`,
  `lob = 0.5 + ((1/4 - 0.04) - 0.5) * len`, `clp = 1/lob`, the tap weight (`2/5*d2 - 1`, `25/16`
  rescale) and the final clamp to min/max of `f g j k`. Differences: exact `1/x` and `rsqrt` instead
  of the `APrxLo` approximations, and edge coordinates are clamped.
- **RCAS: approximation, now fixed.** The old limiter used the min/max of the four neighbours only,
  where the original uses `min(ring, e)` and `max(ring, e)` (the centre pixel counts), added
  `1e-5` epsilons, and mapped sharpness with an ad hoc blend. Now:
  `hitMin = min(mn4, e) / (4 mx4)`, `hitMax = (1 - max(mx4, e)) / (4 mn4 - 4)`,
  `lobe = max(-FSR_RCAS_LIMIT, min(max3(lobeRGB), 0)) * con`, `FSR_RCAS_LIMIT = 0.25 - 1/16`,
  `con = exp2(-sharpness)` with sharpness in stops (0 = maximum, AMD default 0.2); the optional
  `FSR_RCAS_DENOISE` term stays off, as in the default sample. Only deviation: divisions are guarded
  against a zero denominator (the original relies on hardware `rcp`).

## 4. Cost per size

Multiply-adds per source pixel counted from the shader text: Restore S about 900, Upscale x2 S
about 1 000, Restore M about 2 000, Upscale x2 M about 2 100 (the conv layers run at source
resolution; only depth-to-space runs at 2x). So S is about 2 k MAC (4 kFLOP) and M about 4.1 k MAC
(8 kFLOP) per source pixel, independent of the output size. At 24 fps (arithmetic estimates, not
measurements):

| Source           | S per frame / per second | M per frame / per second |
| ---------------- | ------------------------ | ------------------------ |
| 480p (0.41 Mpx)  | 1.7 GFLOP / 40 GFLOP/s   | 3.4 GFLOP / 80 GFLOP/s   |
| 720p (0.92 Mpx)  | 3.7 GFLOP / 90 GFLOP/s   | 7.5 GFLOP / 180 GFLOP/s  |
| 1080p (2.07 Mpx) | 8.3 GFLOP / 200 GFLOP/s  | 17 GFLOP / 400 GFLOP/s   |

A recent integrated GPU peaks at roughly 0.4-2 TFLOP/s and web shaders rarely reach 30-40 % of it.
Expectation (unverified on hardware): S fits a 24 fps budget at a 720p source with 1080p or 4K
output on integrated GPUs, and at a 1080p source only on mid-range or better; M fits 480p-720p
sources on integrated GPUs and 1080p sources only on discrete GPUs. Output size barely matters (4K
output adds depth-to-space and a bilinear fit pass), but memory does: M keeps 7 `RGBA16F` textures
at source size (about 52 MB at 720p, 116 MB at 1080p). The frame-time monitor with opt-in
auto-disable already guards slow devices.

## 5. Recommendation (implemented)

- **Ligero** = Anime4K Mode A fast: `Restore_CNN_S` then `Upscale_CNN_x2_S`.
  **Calidad** = Mode A: `Restore_CNN_M` then `Upscale_CNN_x2_M`. "Maxima calidad" keeps using
  Calidad. L, VL and UL are too heavy for a 24 fps budget on integrated GPUs and are not offered.
- Not implemented: Modes B and C, `Clamp_Highlights` (needs a statistics pass) and the A+A second
  upscale. The pipeline keeps its own deband and sharpen stages around the CNN.
- Both backends from the same pass graph, loaded lazily, WebGPU preferred, WebGL2 fallback. No
  dependency: an own port of the original GLSL, kept verbatim as vendored files and translated at
  runtime by a small pure parser (metadata, pass graph, GLSL or WGSL). The four files (about 109 KB
  raw) are dynamic chunks fetched only when an Anime4K option is on.
- The upscale stage is skipped when the output is not more than 1.2x the source on both axes (the
  shaders' own `//!WHEN`); the x2 result is resampled to the output size with a bilinear pass.

## Sources

- <https://github.com/bloc97/Anime4K> and `md/GLSL_Instructions_Advanced.md`
- <https://github.com/GPUOpen-Effects/FidelityFX-FSR> (`ffx-fsr/ffx_fsr1.h`)
- <https://www.npmjs.com/package/anime4k-webgpu>, <https://github.com/Anime4KWebBoost/Anime4K-WebGPU>
- <https://www.npmjs.com/package/anime4k>, <https://www.npmjs.com/package/anime4k.js>
- <https://github.com/sb2702/websr>, <https://github.com/chenmozhijin/Anime4K-WebExtension>
