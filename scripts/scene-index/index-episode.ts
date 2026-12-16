/**
 * Streams a time window of one episode through ffmpeg; writes fingerprints.
 *
 * @module scripts/scene-index/index-episode
 *
 * @remarks
 * HLS: only the segments overlapping the window are downloaded (a few in
 * parallel, in order) and piped to ffmpeg's stdin. Per decoded 320x180 frame:
 * Color Layout; a frame whose Color Layout equals one of the last 50 kept
 * within 2 s is dropped (trace.moe dedup); kept frames get pHash and dHash.
 * Primary positives are cut from the same pass. Resumable: the JSON sidecar
 * is written last.
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { DECODE, paths } from './config'
import { spawnFfmpeg } from './ffmpeg'
import { probe, probeFps } from './probe'
import { FrameWriter, RECORD_BYTES } from './frame-store'
import { fetchBytes, hlsBytes, loadPlaylist } from './hls'
import { windowOf } from './playlist'
import { adoptPositive, saveSecondary } from './queries'
import type { EpisodeSidecar, PlayableSource } from './types'
import { type Job, withHwFallback } from './throughput-job'
import { decodeSetup, isAltMode } from './throughput-decode'
import { planPositives, windowStart } from './window'

/** Indexes one window; throws on failure (no sidecar is written). */
export const indexOnce = async (
  job: Job,
  hw: boolean
): Promise<EpisodeSidecar> => {
  const t0 = Date.now()
  const { malId, ep, primary: src } = job
  const alt = isAltMode(hw)
  const counter = { bytes: 0 }
  let pl = src.format === 'hls' ? await loadPlaylist(src.url) : null
  if (pl?.encrypted) pl = null
  const total = pl ? pl.durationSec : (await probe(src.url)).durationSec
  // `windowSec <= 0` indexes the whole episode.
  const windowSec = job.windowSec > 0 ? job.windowSec : total
  const start = job.windowSec > 0 ? windowStart(malId, ep, total, windowSec) : 0
  const win = pl ? windowOf(pl, start, windowSec) : null
  const firstStart = win ? win.firstStart : start
  const spanSec = win ? win.spanSec : Math.min(windowSec, total - start)

  const head: Uint8Array[] = []
  let fps: number
  if (win) {
    if (win.pl.init) head.push(await fetchBytes(win.pl.init, counter))
    head.push(await fetchBytes(win.pl.segments[0].url, counter))
    fps = await probeFps(Buffer.concat(head))
  } else fps = (await probe(src.url)).fps

  const plan = planPositives(
    job.slots,
    firstStart,
    spanSec,
    fps,
    job.secondary !== null
  )
  // Cheap and idempotent: done first so a budget stop never wastes a window.
  // Alt decode modes cut no frames in the pass, so every positive is a still.
  for (const p of plan.filter((x) => alt || (x.secondary && job.secondary))) {
    const second = p.secondary && job.secondary
    await saveSecondary(
      p.id,
      malId,
      ep,
      p.t,
      second ? (job.secondary as PlayableSource) : src,
      second ? 'secondary' : 'primary'
    )
  }
  const inPass = alt ? [] : plan.filter((p) => !p.secondary)
  const frameSet = [...new Set(inPass.map((p) => p.frame))].sort(
    (a, b) => a - b
  )
  const tmp = mkdtempSync(join(tmpdir(), 'scene-pass-'))
  const seek = win ? undefined : { start, len: windowSec }
  const dec = decodeSetup(win ? null : src.url, hw, frameSet, tmp, seek)
  const proc = spawnFfmpeg(dec.args)
  const errText = proc.stderr
  const feeder = win
    ? (async () => {
        for (const b of head) await proc.write(b)
        for await (const b of hlsBytes(win.pl, counter, head.length))
          await proc.write(b)
      })()
        .catch((e) => {
          proc.kill()
          throw e
        })
        .finally(() => proc.end())
    : Promise.resolve(proc.end())

  const writer = new FrameWriter()
  const decoded = await dec.fingerprint(proc, firstStart, fps, writer)
  const [code] = await Promise.all([proc.exited, feeder])
  if (code !== 0 || decoded === 0) {
    rmSync(tmp, { recursive: true, force: true })
    throw new Error(
      `ffmpeg exit ${code}, ${decoded} frames: ${(await errText).slice(0, 300)}`
    )
  }
  for (const p of inPass) {
    const jpg = join(tmp, `p${frameSet.indexOf(p.frame) + 1}.jpg`)
    if (!existsSync(jpg)) continue
    adoptPositive(jpg, p.id, { malId, episode: ep, t: p.t }, src)
  }
  rmSync(tmp, { recursive: true, force: true })

  const bytes = writer.finish(paths.episodeBin(malId, ep))
  const sidecar: EpisodeSidecar = {
    malId,
    episode: ep,
    kind: job.kind,
    provider: src.provider,
    hardsub: src.hardsub,
    variantHeight: src.height,
    fps,
    durationSec: total,
    framesDecoded: decoded,
    framesKept: writer.count,
    bytes,
    wallMs: Date.now() - t0,
    recordBytes: RECORD_BYTES,
    windowStartSec: firstStart,
    windowSec: spanSec,
    networkBytes: counter.bytes,
    ...(alt && { decode: DECODE, hwaccel: hw ? 'vaapi' : 'none' }),
  }
  mkdirSync(dirname(paths.episodeJson(malId, ep)), { recursive: true })
  writeFileSync(paths.episodeJson(malId, ep), JSON.stringify(sidecar))
  return sidecar
}

/** Indexes one window; a failing hardware decode is retried in software. */
export const indexEpisode = (job: Job): Promise<EpisodeSidecar> =>
  withHwFallback(job, indexOnce)
