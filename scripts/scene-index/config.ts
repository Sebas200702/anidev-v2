/**
 * Paths and knobs of the scene-index pilot.
 *
 * @module scripts/scene-index/config
 */
import { homedir } from 'node:os'
import { join } from 'node:path'

/** Frame size every episode is decoded to (trace.moe uses the same). */
export const FRAME_W = 320
export const FRAME_H = 180
export const FRAME_BYTES = FRAME_W * FRAME_H * 3

export const DATA_DIR =
  process.env.SCENE_PILOT_DIR ?? join(homedir(), 'anidev-scene-pilot')
/** Local dev server that signs and proxies the streams. */
export const APP_URL = process.env.SCENE_APP_URL ?? 'http://localhost:4321'
const numFlag = (name: string): number | undefined => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? Number(process.argv[at + 1]) : undefined
}
/** `--no-aniskip` turns the op/ed handling (S22) off: every episode is indexed whole. */
export const ANISKIP = !process.argv.includes('--no-aniskip')
/** `--direct`: fetch segments straight from the upstream CDN (see `direct-fetch.ts`). */
export const DIRECT = process.argv.includes('--direct')
/** Episodes processed in parallel (`--episode-concurrency`, 4 with `--direct`). */
export const CONCURRENCY =
  numFlag('episode-concurrency') ??
  Number(process.env.CONCURRENCY ?? (DIRECT ? 4 : 2))
/** Segments in flight per episode (`--segment-concurrency`, 8 with `--direct`). */
export const SEGMENT_CONCURRENCY =
  numFlag('segment-concurrency') ??
  Number(process.env.SEGMENT_CONCURRENCY ?? (DIRECT ? 8 : 4))
/** `-threads` of every ffmpeg process. */
export const FFMPEG_THREADS = Number(process.env.FFMPEG_THREADS ?? 1)
/** Indexed minutes per episode and data budget (bandwidth is limited). */
export const WINDOW_MIN = Number(process.env.WINDOW_MIN ?? 8)
export const MAX_MB = Number(process.env.MAX_MB ?? 600)
/** `--shard k/n` (or `SHARD=k/n`): this process is shard k of n (0-based). */
export const parseShard = (
  raw: string | undefined
): { k: number; n: number } => {
  if (!raw) return { k: 0, n: 1 }
  const m = /^(\d+)\/(\d+)$/.exec(raw.trim())
  const k = Number(m?.[1])
  const n = Number(m?.[2])
  if (!m || n < 1 || k >= n)
    throw new Error(`invalid shard "${raw}" (expected k/n with 0 <= k < n)`)
  return { k, n }
}
const shardArg = process.argv.indexOf('--shard')
export const SHARD = parseShard(
  shardArg >= 0 ? process.argv[shardArg + 1] : process.env.SHARD
)

/** What is decoded: every frame, keyframes only, or N fps (default `all`). */
export type DecodeMode =
  | { kind: 'all' }
  | { kind: 'keyframe' }
  | { kind: 'sample'; fps: number }
export const parseDecode = (raw: string | undefined): DecodeMode => {
  if (!raw || raw === 'all') return { kind: 'all' }
  if (raw === 'keyframe') return { kind: 'keyframe' }
  const m = /^sample:(\d+(?:\.\d+)?)$/.exec(raw)
  if (!m || Number(m[1]) <= 0)
    throw new Error(
      `invalid decode mode "${raw}" (all | keyframe | sample:<fps>)`
    )
  return { kind: 'sample', fps: Number(m[1]) }
}
const flag = (name: string): string | undefined => {
  const at = process.argv.indexOf(`--${name}`)
  return at >= 0 ? process.argv[at + 1] : undefined
}
/** `--decode all|keyframe|sample:N` (or `DECODE`): throughput lever 1. */
export const DECODE = parseDecode(flag('decode') ?? process.env.DECODE)
/** `--hwaccel vaapi` (or `HWACCEL`): throughput lever 2; falls back to software. */
export const HWACCEL: 'none' | 'vaapi' =
  (flag('hwaccel') ?? process.env.HWACCEL ?? 'none') === 'vaapi'
    ? 'vaapi'
    : 'none'
/** Render node used by VAAPI. */
export const VAAPI_DEVICE = process.env.VAAPI_DEVICE ?? '/dev/dri/renderD128'
export const SEED = Number(process.env.SCENE_SEED ?? 1)

/** Trace.moe dedup: drop an exact Color Layout repeat among the last 50 within 2 s. */
export const DEDUP_WINDOW = 50
export const DEDUP_SECONDS = 2

export const paths = {
  manifest: join(DATA_DIR, 'manifest.json'),
  episodeBin: (malId: number, ep: number) =>
    join(DATA_DIR, 'index', String(malId), `${ep}.bin`),
  episodeJson: (malId: number, ep: number) =>
    join(DATA_DIR, 'index', String(malId), `${ep}.json`),
  queryDir: join(DATA_DIR, 'queries'),
  skipped: join(DATA_DIR, 'skipped.log'),
}
