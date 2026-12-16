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
/** Episodes processed in parallel. */
export const CONCURRENCY = Number(process.env.CONCURRENCY ?? 2)
/** `-threads` of every ffmpeg process. */
export const FFMPEG_THREADS = Number(process.env.FFMPEG_THREADS ?? 1)
/** Indexed minutes per episode and data budget (bandwidth is limited). */
export const WINDOW_MIN = Number(process.env.WINDOW_MIN ?? 8)
export const MAX_MB = Number(process.env.MAX_MB ?? 600)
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
