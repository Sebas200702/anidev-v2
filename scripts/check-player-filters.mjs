/**
 * Manual check of the player filter backends in a real browser.
 *
 * Bundles the WebGL2 and WebGPU backends and runs them in headless Chromium
 * over SwiftShader (software GL and software Vulkan; WebGPU is skipped when
 * the browser exposes no adapter):
 *
 * 1. every pass over a synthetic banded gradient with a hard edge: prints one
 *    row of output pixels, proving the shaders compile, link and run;
 * 2. the real Anime4K S and M pipelines and FSR RCAS over a fixture frame,
 *    compared with a CPU reference (`player-filters-reference.mjs`, written
 *    independently of the app code): fails when the mean or the largest
 *    difference is too big;
 * 3. frame time per pass list at realistic sizes (software numbers say
 *    nothing about real GPUs).
 *
 * Usage: `bun scripts/check-player-filters.mjs`
 * Optional: `CHROMIUM_PATH=<chrome executable>` to use a specific browser.
 */
import { dirname, resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { measure } from './player-filters-browser.mjs'
import { PASSES, REFERENCE_SIZE, TIMED } from './player-filters-cases.mjs'
import { runShader } from './player-filters-reference.mjs'
import { rcasReference } from './player-filters-rcas.mjs'

const root = new URL(
  '../src/domains/player/filters/',
  import.meta.url
).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const entry = `${root}webgl/index.ts`
const gpuEntry = `${root}webgpu/index.ts`

// Vite resolves `?raw` imports (the vendored Anime4K shaders); Bun needs a hint.
const rawText = {
  name: 'raw-text',
  setup(build) {
    build.onResolve({ filter: /\?raw$/ }, (args) => ({
      path: resolve(dirname(args.importer), args.path.replace(/\?raw$/, '')),
      namespace: 'raw-text',
    }))
    build.onLoad({ filter: /.*/, namespace: 'raw-text' }, async (args) => ({
      contents: `export default ${JSON.stringify(await Bun.file(args.path).text())}`,
      loader: 'js',
    }))
  },
}

const bundle = async (path) => {
  const built = await Bun.build({
    entrypoints: [path],
    target: 'browser',
    format: 'esm',
    plugins: [rawText],
  })
  if (!built.success) throw new Error(built.logs.join('\n'))
  return built.outputs[0].text()
}

// WebGPU needs a secure context: localhost counts, about:blank does not.
const server = Bun.serve({
  port: 0,
  fetch: () =>
    new Response('<!doctype html><title>filters</title>', {
      headers: { 'content-type': 'text/html' },
    }),
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-unsafe-webgpu',
    '--use-webgpu-adapter=swiftshader',
    '--enable-features=Vulkan,WebGPU',
    '--ignore-gpu-blocklist',
  ],
})
const page = await browser.newPage()
const seen = new Set()
page.on('console', (message) => {
  const text = message.text().split(/\r?\n/).slice(0, 6).join(' | ')
  if (seen.has(text)) return
  seen.add(text)
  console.log('[browser]', text)
})
await page.goto(`http://localhost:${server.port}/`)

const shaderText = (name) =>
  readFileSync(`${root}anime4k/vendor/Anime4K_${name}.glsl`, 'utf8')

let failed = false
for (const [label, path, factory] of [
  ['webgl2', entry, 'createWebGl2Backend'],
  ['webgpu', gpuEntry, 'createWebGpuBackend'],
]) {
  const code = await bundle(path)
  const result = await page.evaluate(measure, {
    code,
    factory,
    passes: PASSES,
    timed: TIMED,
    reference: { size: REFERENCE_SIZE },
  })
  if (!result) {
    console.log(`${label}: not available in this browser`)
    continue
  }
  for (const [name, pixels] of Object.entries(result.rows)) {
    console.log(label.padEnd(7), name.padEnd(12), pixels.join(' '))
  }

  const [w, h] = REFERENCE_SIZE
  const toImage = (data, width, height) => ({
    w: width,
    h: height,
    data: Float32Array.from(data, (v) => v / 255),
  })
  const source = toImage(result.reference.source, w, h)
  const compare = (name, gpu, expected) => {
    let sum = 0
    let max = 0
    const n = expected.w * expected.h
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) {
        // The canvas holds 8-bit values: clamp the unbounded reference.
        const want = Math.min(Math.max(expected.data[i * 4 + c], 0), 1)
        const d = Math.abs(gpu.data[i * 4 + c] - want) * 255
        sum += d
        max = Math.max(max, d)
      }
    }
    const mean = sum / (n * 3)
    const ok = mean < 1.5 && max < 12
    failed ||= !ok
    console.log(
      label.padEnd(7),
      `reference ${name}`.padEnd(22),
      `mean ${mean.toFixed(2)} max ${max.toFixed(1)} (of 255)`,
      ok ? 'OK' : 'FAIL'
    )
  }
  for (const [name, files] of [
    ['anime4k-S', ['Restore_CNN_S', 'Upscale_CNN_x2_S']],
    ['anime4k-M', ['Restore_CNN_M', 'Upscale_CNN_x2_M']],
  ]) {
    const expected = files.reduce(
      (img, f) => runShader(shaderText(f), img),
      source
    )
    compare(name, toImage(result.reference[name], w * 2, h * 2), expected)
  }
  compare(
    'rcas (0.7 stops)',
    toImage(result.reference.rcas, w, h),
    rcasReference(source, 0.7)
  )

  for (const [name, ms] of Object.entries(result.times)) {
    console.log(
      label.padEnd(7),
      name.padEnd(22),
      `${ms.toFixed(1)} ms/frame (software GL, incl. readback)`
    )
  }
}
await browser.close()
server.stop()
if (failed) {
  console.error('reference comparison failed')
  process.exit(1)
}
