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

## 6. Tuning on a real GPU (2026-12-16)

Measured with `bun scripts/bench-player-filters.mjs` on an Intel Iris Xe (Chrome, WebGPU). The
scene is **drawn, not real anime**, then degraded; "old" adds a stronger blur and film grain. The
numbers rank variants, they do not predict a given episode.

480p "old" source, WebGPU. GPU ms are for that source size; edge error: lower is better.

| Preset        | PSNR 1080p | SSIM  | Edge error | ms 480p>1080p | ms 720p>1080p | ms 720p>4K |
| ------------- | ---------- | ----- | ---------- | ------------- | ------------- | ---------- |
| No filter     | 23.37      | 0.769 | 40.4       | 3-4           | 4             | 6          |
| Performance   | 25.36      | 0.813 | 34.1       | 6.6           | 6.3           | 13.3       |
| Medium        | 25.90      | 0.884 | 32.0       | 6.4           | 11.0          | 15.9       |
| High quality  | 26.35      | 0.901 | 30.7       | 9.3           | 16.5          | 23.3       |
| Ultra quality | 26.90      | 0.909 | 26.7       | 12.4          | 17.4          | 21.8       |
| Ultra+        | 26.96      | 0.913 | 26.4       | 17.6          | 16.5          | 32.9       |

Ultra+ only separates from Ultra on 1440p and 4K outputs (720p to 4K: PSNR 31.5 against 31.0, edge
error 21.9 against 24.5); on a 1080p screen the difference is small. At 720p to 1080p Ultra and
Ultra+ run the same passes. Repeated runs vary by a few ms.

Against the previous version (both interleaved, median of three rounds, plugged in). "Same network" is
Anime4K Restore M + Upscale M without any other filter, so it compares only the engine:

| GPU ms per frame     | 480p>1080p | 720p>1080p | 1080p>1080p | 1440x1080>902x678 | 1080p>4K |
| -------------------- | ---------- | ---------- | ----------- | ----------------- | -------- |
| Same network, before | 8.9        | 17.5       | 19.4        | 14.8              | 42.7     |
| Same network, now    | 8.8        | 18.1       | 15.2        | 7.5               | 32.5     |
| Saver, before        | 2.9        | 4.4        | 6.4         | 4.4               | 8.5      |
| Balanced, before     | 3.8        | 4.5        | 6.9         | 4.6               | 13.4     |
| Performance, now     | 4.6        | 6.5        | 10.4        | 6.4               | 18.4     |
| Medium, now          | 7.1        | 11.4       | 12.4        | 6.4               | 26.2     |
| Max, before          | 10.3       | 21.0       | 21.1        | 15.7              | 47.6     |
| Ultra, now           | 14.3       | 20.4       | 22.4        | 7.9               | 43.7     |

On the 480p "old" source PSNR / SSIM went from 23.74 / 0.762 (Balanced) to 25.90 / 0.884 (Medium) and
from 26.25 / 0.856 (Max) to 26.90 / 0.909 (Ultra). The two light presets cost more than the ones they
replace; that is the price of redrawing the lines.

**Live, on a real episode** (1440x1080, 24 fps; previous and current code on the same playing video,
two rounds averaged, plugged in). Latency is the median from copying the frame to the GPU finishing
it. At normal speed every preset of both versions holds 24 fps, so only latency differs:

| Latency at 24 fps    | 902x678 (page) | 1440x1080 | 2880x2160 |
| -------------------- | -------------- | --------- | --------- |
| Saver, before        | 7 ms           | 7 ms      | 11 ms     |
| Performance, now     | 9 ms           | 14 ms     | 20 ms     |
| Balanced, before     | 8 ms           | 10 ms     | 17 ms     |
| Medium, now          | 11 ms          | 16 ms     | 23 ms     |
| Max, before          | 21 ms          | 21 ms     | 38 ms     |
| Ultra, now           | 13 ms          | 19 ms     | 33 ms     |

Played 2.5 times faster (60 fps) to find the ceiling, at 2880x2160:

| 60 fps source to 4K | Filtered fps | Latency | Video fps |
| ------------------- | ------------ | ------- | --------- |
| Balanced, before    | 54           | 13 ms   | 54        |
| Medium, now         | 40           | 24 ms   | 57        |
| Max, before         | 26           | 145 ms  | 26        |
| Ultra, now          | 26           | 38 ms   | 59        |

When the GPU cannot keep up, the previous version queued frames: latency grew and the video itself
slowed down. Now it skips filtered frames and the video keeps its rate. The cost of one frame in
flight is a lower ceiling on 60 fps video at 1440x1080: 53 fps in Ultra against 57 in Max.

**Vulkan.** Vulkan Video only decodes and encodes; it has no scaling stage. Chrome on Windows runs
WebGPU on D3D12. Forcing WebGL2 onto Vulkan (`CHROMIUM_ARGS=--use-angle=vulkan`) is usually 5-30 %
faster than WebGL2 on D3D11, but no faster than WebGPU, and a page cannot choose it.

Decisions:

- **Shared texture reads and `shader-f16`.** Each CNN layer read every texel twice; now once, with
  the convolutions in half precision. Same picture; the gain shows on large sources (next table).
- **Edge smoothing (own pass).** Averages along the line direction (structure tensor), so stair steps
  and wobbles go away without widening the line. In Max it cuts overshoot by about a quarter at the
  same SSIM and costs about 0.2 dB; it is a user slider, 65 % in Medium and High and 100 % in Ultra.
- **EASU instead of bilinear** to take the x2 image to the output size, except at exactly x2, where
  it would soften a finished image.
- **Second restore only up to 576p.** At 720p it lowers PSNR (33.5 to 32.2) and doubles the halos.
- **RCAS instead of CAS** after Anime4K: less overshoot for the same sharpness.
- **Denoise stays on before Anime4K**: the CNN redraws grain as texture.
- **Shrink first.** When the player box is smaller than the video, the picture is reduced before
  filtering (not with deblocking, which needs the block grid). Real 1440x1080 episode in a 902x678
  box: Ultra+ went from about 40 to 28 ms and Ultra from 35 to 28 ms per frame.
- **A fixed output is a ceiling**: no more pixels than the player box shows.
- **Frame time includes the GPU.** It used to time the submission only (about 1 ms), so the slow
  notice and auto-disable could hardly fire. One frame is in flight at a time.
- Tried and rejected: warp-style line thinning, clamping to the source range (both lower PSNR), and
  sharpening before or harder in FSR (amplifies grain; SSIM falls to 0.39-0.67).

FSR mode needs float render targets on WebGL2, like Anime4K.

### Other technologies

| Technology             | Usable in the page? | Why                                                                                        |
| ---------------------- | ------------------- | ------------------------------------------------------------------------------------------ |
| FSR 2 / 3 / 4          | No                  | Need depth, motion vectors and camera jitter from a game engine; FSR 4 docs list them      |
| DLSS, unofficial ports | No                  | Native game mods (AMD HIP, Intel Xe2); same game-engine inputs; not a web API              |
| RTX Video SR / SDK     | Not from code       | Driver feature on the plain `<video>`, or a native SDK for RTX 20 and newer; no port found |
| Anime4K Restore Soft   | Yes, adopted        | The "Soft lines" switch: almost no halos, but softer                                       |
| ArtCNN C4F16 (MIT)     | Yes, measured       | Small gain for a large cost: see below                                                     |

**ArtCNN** (`0837e53`, C4F16, ported to WebGPU compute with `shader-f16` as a throwaway prototype).
One x2 takes about 21 ms from 480p and 46 ms from 720p. Alone it does not restore an old source
(PSNR 23.8). After our denoise and restore, the DS variant gains 0.2 to 0.3 dB over Anime4K Upscale M
(480p old: 26.58 against 26.36; 720p: 33.76 against 33.45). Not adopted.

**Anime4K Restore Soft** in place of Restore: in Ultra, overshoot falls from 21.7 to 0.7 (480p) and
from 11.4 to 0.7 (720p), but PSNR drops 0.5 dB on clean sources and 1.7 dB on old ones, and lines look
softer. Offered as the "Soft lines" switch, off in every preset.

**Casting.** Filters draw in this page, and Google's Default Media Receiver plays the original stream
on the TV and cannot run our code. Filtering there needs a custom Web Receiver (registered, HTTPS,
our JavaScript); Google's docs state nothing about WebGL or WebGPU on receivers, so it has to be
measured on a real device first.

## Sources

- <https://gpuopen.com/manuals/fsr_sdk/techniques/super-resolution-ml/>
- <https://developers.google.com/cast/docs/web_receiver>
- <https://blogs.nvidia.com/blog/rtx-video-super-resolution>
- <https://developer.nvidia.com/rtx-video-sdk/getting-started>
- <https://www.khronos.org/blog/an-introduction-to-vulkan-video>
- <https://github.com/Artoriuz/ArtCNN>
- <https://hothardware.com/news/amd-radeon-gpus-get-dlss-sr-rr-fg-nr>,
  <https://www.hwcooling.net/en/dlss-5-now-running-on-intel-gpus-too-ai-wrote-the-support/>

- <https://github.com/bloc97/Anime4K> and `md/GLSL_Instructions_Advanced.md`
- <https://github.com/GPUOpen-Effects/FidelityFX-FSR> (`ffx-fsr/ffx_fsr1.h`)
- <https://www.npmjs.com/package/anime4k-webgpu>, <https://github.com/Anime4KWebBoost/Anime4K-WebGPU>
- <https://www.npmjs.com/package/anime4k>, <https://www.npmjs.com/package/anime4k.js>
- <https://github.com/sb2702/websr>, <https://github.com/chenmozhijin/Anime4K-WebExtension>
