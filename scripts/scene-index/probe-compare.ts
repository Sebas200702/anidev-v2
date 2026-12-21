/**
 * Compares the frames a browser probe uploaded with ffmpeg frames of the SAME
 * source at pts -1.5 s .. +1.5 s (S28 T41): best time offset, pHash distances
 * and pixel statistics (luma, contrast, levels, gamma).
 *
 * @module scripts/scene-index/probe-compare
 *
 * @example
 * ```bash
 * set -a; . .env; set +a; export REDIS_URL=redis://localhost:6379 \
 *   SCENE_APP_URL=http://localhost:4322 SCENE_PILOT_DIR=$HOME/anidev-scene-top100
 * bun scripts/scene-index/probe-compare.ts --dir $SCENE_PILOT_DIR/probes/<probe>
 * ```
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import sharp from 'sharp'
import { hammingDistance } from '@lib/image-hash'
import { frameHashes } from '@lib/scene-fingerprint'
import { probeMetaSchema } from '@search/components/scene-hash-lab/probe-schema'
import { FRAME_H, FRAME_W } from './config'
import type { ByteCounter } from './hls'
import { createSegmentDecoder } from './probe-decode'
import { bestOffset, summarizeOffsets } from './probe-offset'
import {
  meanStats,
  printAggregate,
  printRows,
  type ProbeRow,
} from './probe-report'
import { resolveProbeSource } from './probe-source'
import { pixelStats } from './probe-stats'

const HALF_WINDOW_MS = 1500

const dirArg = () => {
  const at = process.argv.indexOf('--dir')
  if (at < 0 || !process.argv[at + 1])
    throw new Error('usage: --dir <probe dir>')
  return process.argv[at + 1]
}

const readRgb = async (path: string) => {
  const { data, info } = await sharp(path)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  if (info.width !== FRAME_W || info.height !== FRAME_H)
    throw new Error(`${path}: ${info.width}x${info.height}`)
  return new Uint8Array(data)
}

const main = async () => {
  const dir = dirArg()
  const meta = probeMetaSchema.parse(
    JSON.parse(await readFile(join(dir, 'meta.json'), 'utf8'))
  )
  const level = (meta.diagnostics.level ?? null) as { height?: number } | null
  const src = await resolveProbeSource(
    meta.malId,
    meta.episode,
    meta.sourceId,
    level?.height ?? null
  )
  console.log(
    `${meta.sourceId} mal ${meta.malId} ep ${meta.episode}, ${meta.frames.length} frames, ` +
      `rendition ${src.height ?? '?'}p, capture ${meta.captureMode}, ${String(meta.diagnostics.userAgent).slice(0, 80)}\n`
  )
  const counter: ByteCounter = { bytes: 0 }
  const decoder = createSegmentDecoder(src.playlist, counter)
  const rows: ProbeRow[] = []
  for (const [index, fr] of meta.frames.entries()) {
    const png = await readRgb(
      join(dir, `frame-${String(index).padStart(2, '0')}.png`)
    )
    const ref = await frameHashes(png, FRAME_W, FRAME_H)
    const cands = await decoder.around(fr.ptsMs, HALF_WINDOW_MS)
    const scored = await Promise.all(
      cands.map(async (c) => ({
        frame: c,
        offsetMs: Math.round(c.timeSec * 1000 - fr.ptsMs),
        dist: hammingDistance(
          ref.phash,
          (await frameHashes(c.rgb, FRAME_W, FRAME_H)).phash
        ),
      }))
    )
    const best = bestOffset(scored)
    if (!best) {
      console.log(`frame ${index}: no ffmpeg frames around ${fr.ptsMs} ms`)
      continue
    }
    const pick = scored.find((s) => s.offsetMs === best.offsetMs)
    rows.push({
      index,
      ptsMs: fr.ptsMs,
      currentTime: fr.currentTime,
      mediaTime: fr.mediaTime,
      offsetMs: best.offsetMs,
      dist: best.dist,
      dist0: best.dist0,
      selfDist: hammingDistance(BigInt(`0x${fr.phash}`), ref.phash),
      stats: pixelStats(png, (pick as (typeof scored)[number]).frame.rgb),
    })
  }
  printRows(rows)
  const maxDistance = meta.maxDistance ?? 12
  const summary = summarizeOffsets(rows, maxDistance)
  const mean = meanStats(rows)
  printAggregate(summary, mean, maxDistance)
  console.log(`  downloaded ${(counter.bytes / 1e6).toFixed(1)} MB`)
  await writeFile(
    join(dir, 'compare.json'),
    JSON.stringify(
      { source: meta.sourceId, height: src.height, summary, mean, rows },
      null,
      2
    )
  )
  console.log(`\nWrote ${join(dir, 'compare.json')}`)
}

await main().then(
  () => process.exit(0),
  (error) => {
    console.error(error)
    process.exit(1)
  }
)
