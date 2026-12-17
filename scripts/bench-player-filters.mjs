/**
 * Speed and quality bench of the player filters on this machine's real GPU.
 *
 * Draws an anime-like scene (line art, hair strands, cel shading, sky
 * gradient) at 1080p as ground truth, degrades it to what an old SD release
 * looks like (blur, downscale, JPEG blocks), runs every case of
 * `player-filters-bench-cases.mjs` and prints GPU ms per frame plus PSNR,
 * SSIM, edge error and overshoot (ringing) against the ground truth.
 *
 * Usage: `bun scripts/bench-player-filters.mjs [--backend webgpu|webgl2]
 * [--only <text>] [--out <folder for PNG crops>] [--speed | --quality]`
 * Optional: `CHROMIUM_PATH=<chrome executable>` (installed Chrome by default),
 * `CHROMIUM_ARGS=<extra flags>`, for example `--use-angle=vulkan`.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { bench } from './player-filters-bench-browser.mjs'
import { QUALITY, SPEED } from './player-filters-bench-cases.mjs'
import { bundleBackend } from './player-filters-bundle.mjs'

const arg = (name) => {
  const at = process.argv.indexOf(`--${name}`)
  return at < 0 ? undefined : process.argv[at + 1]
}
const has = (name) => process.argv.includes(`--${name}`)
const only = arg('only')
const kept = (cases) =>
  Object.fromEntries(
    Object.entries(cases).filter(([name]) => !only || name.includes(only))
  )
const kinds = [
  ['webgpu', 'createWebGpuBackend'],
  ['webgl2', 'createWebGl2Backend'],
].filter(([kind]) => !arg('backend') || arg('backend') === kind)

const server = Bun.serve({
  port: 0,
  fetch: () =>
    new Response('<!doctype html><title>bench</title>', {
      headers: { 'content-type': 'text/html' },
    }),
})
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_PATH
    ? { executablePath: process.env.CHROMIUM_PATH }
    : { channel: 'chrome' }),
  args: [
    '--enable-unsafe-webgpu',
    '--ignore-gpu-blocklist',
    ...(process.env.CHROMIUM_ARGS?.split(' ') ?? []),
  ],
})
const out = arg('out')
if (out) mkdirSync(out, { recursive: true })

for (const [kind, factory] of kinds) {
  const page = await browser.newPage()
  page.on('console', (m) => console.log('[browser]', m.text().slice(0, 400)))
  await page.goto(`http://localhost:${server.port}/`)
  const result = await page.evaluate(bench, {
    code: await bundleBackend(kind),
    factory,
    speed: has('quality') ? {} : kept(SPEED),
    quality: has('speed') ? {} : kept(QUALITY),
    images: Boolean(out),
  })
  if (!result) {
    console.log(`${kind}: not available`)
    continue
  }
  console.log(`\n${kind} on ${result.gpu}`)
  for (const [name, t] of Object.entries(result.speed)) {
    console.log(
      name.padEnd(34),
      `gpu ${t.gpu.toFixed(2).padStart(7)} ms   cpu ${t.cpu.toFixed(2)} ms`
    )
  }
  for (const [name, q] of Object.entries(result.quality)) {
    console.log(
      name.padEnd(34),
      `psnr ${q.psnr.toFixed(2)}  ssim ${q.ssim.toFixed(4)}`,
      ` edge ${q.edge.toFixed(2)}  sharp ${q.sharp.toFixed(3)}`,
      ` overshoot ${q.overshoot.toFixed(2)}`
    )
  }
  for (const [name, url] of Object.entries(result.images)) {
    const file = `${out}/${kind}-${name.replaceAll(/[^\w.-]+/g, '_')}.png`
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'))
  }
  await page.close()
}
await browser.close()
server.stop()
