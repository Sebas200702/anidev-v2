/**
 * Manual check of the player filter backends in a real browser.
 *
 * Bundles the WebGL2 (and, when the browser exposes an adapter, WebGPU)
 * backend, runs every pass over a synthetic banded gradient with a hard edge
 * and prints one row of output pixels per pass. It proves the shaders
 * compile, link and produce plausible pixels; it is not a visual-quality
 * test.
 *
 * Also reports the average frame time per pass list. SwiftShader is a CPU
 * rasteriser: the numbers say nothing about real GPUs.
 *
 * Usage: `bun scripts/check-player-filters.mjs`
 * Optional: `CHROMIUM_PATH=<chrome executable>` to use a specific browser.
 */
import { chromium } from 'playwright'

const entry = new URL(
  '../src/domains/player/filters/webgl/index.ts',
  import.meta.url
).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const gpuEntry = entry.replace('/webgl/', '/webgpu/')

const bundle = async (path) => {
  const built = await Bun.build({
    entrypoints: [path],
    target: 'browser',
    format: 'esm',
  })
  if (!built.success) throw new Error(built.logs.join('\n'))
  return built.outputs[0].text()
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
})
const page = await browser.newPage()
await page.setContent('<canvas id="src" width="64" height="36"></canvas>')

const PASSES = {
  copy: [],
  deblock: [{ id: 'deblock', strength: 0.65, scale: 'source' }],
  denoise: [{ id: 'denoise', strength: 0.65, scale: 'source' }],
  deband: [{ id: 'deband', strength: 1, scale: 'source' }],
  cas: [{ id: 'cas', strength: 1, scale: 'output' }],
  fsr: [
    { id: 'deband', strength: 0.65, scale: 'source' },
    { id: 'easu', strength: 1, scale: 'output' },
    { id: 'rcas', strength: 0.65, scale: 'output' },
  ],
  'anime4k-light': [
    { id: 'anime4k-restore', strength: 1, scale: 'source' },
    { id: 'anime4k-upscale', strength: 1, scale: 'output' },
  ],
  'anime4k-quality': [
    { id: 'anime4k-restore-quality', strength: 1, scale: 'source' },
    { id: 'anime4k-upscale-quality', strength: 1, scale: 'output' },
  ],
}

for (const [label, path, factory] of [
  ['webgl2', entry, 'createWebGl2Backend'],
  ['webgpu', gpuEntry, 'createWebGpuBackend'],
]) {
  const code = await bundle(path)
  const rows = await page.evaluate(
    async ({ code, factory, passes }) => {
      const url = URL.createObjectURL(
        new Blob([code], { type: 'text/javascript' })
      )
      const mod = await import(url)
      const src = document.getElementById('src')
      const ctx = src.getContext('2d')
      for (let x = 0; x < 64; x++) {
        const v = 100 + Math.floor(x / 16) * 2
        ctx.fillStyle = `rgb(${v},${v},${v})`
        ctx.fillRect(x, 0, 1, 36)
      }
      ctx.fillStyle = '#fff'
      ctx.fillRect(30, 0, 2, 36)
      const backend = await mod[factory]()
      if (!backend) return null
      const out = {}
      for (const [name, list] of Object.entries(passes)) {
        backend.configure(list, { width: 128, height: 72 })
        backend.render(src)
        const bitmap = await createImageBitmap(backend.canvas)
        const flat = new OffscreenCanvas(128, 72).getContext('2d')
        flat.drawImage(bitmap, 0, 0)
        const row = flat.getImageData(0, 36, 128, 1).data
        const pixels = [10, 40, 60, 95, 120].map((x) => row[x * 4])
        // Frame time at 1280x720: render + readback per frame, 10 frames.
        backend.configure(list, { width: 1280, height: 720 })
        const probe = new OffscreenCanvas(1280, 720).getContext('2d', {
          willReadFrequently: true,
        })
        const frame = () => {
          backend.render(src)
          probe.drawImage(backend.canvas, 0, 0)
          probe.getImageData(640, 360, 1, 1)
        }
        frame()
        const t0 = performance.now()
        for (let i = 0; i < 10; i++) frame()
        const ms = (performance.now() - t0) / 10
        out[name] = { pixels, ms }
      }
      return out
    },
    { code, factory, passes: PASSES }
  )
  if (!rows) {
    console.log(`${label}: not available in this browser`)
    continue
  }
  for (const [name, { pixels, ms }] of Object.entries(rows)) {
    console.log(
      label.padEnd(7),
      name.padEnd(16),
      pixels.join(' ').padEnd(18),
      `${ms.toFixed(1)} ms/frame (software GL, 1280x720 output, incl. readback)`
    )
  }
}
await browser.close()
