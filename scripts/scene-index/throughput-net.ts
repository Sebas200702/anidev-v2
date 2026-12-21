/**
 * Download-only throughput of the stream proxy from this machine: fetches the
 * same 8-minute windows the indexer reads and discards the bytes.
 *
 * Usage (env loaded, dev server + scraper up, nothing else indexing):
 *   SEGMENT_CONCURRENCY=8 SEGMENT_GAP_MS=105 bun scripts/scene-index/throughput-net.ts <manifest> [episodes=6]
 * (`SEGMENT_GAP_MS` below 105 exceeds the proxy's 600 requests/min cap.)
 *
 * @module scripts/scene-index/throughput-net
 */
import { readFileSync } from 'node:fs'
import { cliPath } from '@scripts/lib/safe-path'
import { WINDOW_MIN } from './config'
import { hlsBytes, loadPlaylist } from './hls'
import { windowOf } from './playlist'
import { resolveSources } from './resolve-source'
import type { Manifest } from './types'
import { windowStart } from './window'

const manifest: Manifest = JSON.parse(
  readFileSync(cliPath(process.argv[2]), 'utf8')
)
const limit = Number(process.argv[3] ?? 6)
const eps = manifest.full
  .flatMap((a) => a.episodes.map((ep) => ({ malId: a.malId, ep })))
  .slice(0, limit)
let bytes = 0
let segments = 0
let ms = 0
for (const { malId, ep } of eps) {
  const src = (await resolveSources(malId, ep))?.primary
  if (src?.format !== 'hls') continue
  const pl = await loadPlaylist(src.url)
  if (pl.encrypted) continue
  const start = windowStart(malId, ep, pl.durationSec, WINDOW_MIN * 60)
  const win = windowOf(pl, start, WINDOW_MIN * 60)
  const counter = { bytes: 0 }
  const t0 = Date.now()
  for await (const _ of hlsBytes(win.pl, counter)) void _
  const dt = Date.now() - t0
  bytes += counter.bytes
  segments += win.pl.segments.length
  ms += dt
  console.error(
    `${malId} ep${ep} ${src.height}p ${win.pl.segments.length} seg ${(counter.bytes / 1048576).toFixed(1)} MB ${(dt / 1000).toFixed(1)} s`
  )
}
const mb = bytes / 1048576
console.log(
  `concurrency ${process.env.SEGMENT_CONCURRENCY ?? 4} gap ${process.env.SEGMENT_GAP_MS ?? 105} ms: ${segments} segments, ${mb.toFixed(1)} MB in ${(ms / 1000).toFixed(1)} s = ${(mb / (ms / 1000)).toFixed(2)} MB/s, ${(segments / (ms / 1000)).toFixed(1)} req/s`
)
process.exit(0)
