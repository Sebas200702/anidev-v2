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
 *
 * Op/ed (S22, whole HLS episodes only): AniSkip intervals are probed against
 * the themes already indexed for the anime; a known theme's segments are
 * neither downloaded nor decoded (one ffmpeg pass per run of kept segments),
 * a new theme is indexed whole, tagged in the sidecar and registered.
 */
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { paths } from './config'
import { FrameWriter } from './frame-store'
import { fetchBytes, loadPlaylist } from './hls'
import { prepareSkip } from './skip-state'
import { decodeRun } from './index-run'
import { writeSidecar } from './index-sidecar'
import { windowOf } from './playlist'
import { probe, probeFps } from './probe'
import { adoptPositive } from './queries'
import { saveStills } from './index-stills'
import { isAltMode } from './throughput-decode'
import { type Job, withHwFallback } from './throughput-job'
import type { EpisodeSidecar } from './types'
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
  await saveStills(plan, alt, job)
  const inPass = alt ? [] : plan.filter((p) => !p.secondary)
  const frameSet = [...new Set(inPass.map((p) => p.frame))].sort(
    (a, b) => a - b
  )
  const tmp = mkdtempSync(join(tmpdir(), 'scene-pass-'))

  // Op/ed handling: only whole HLS episodes without in-pass positives.
  const skip = await prepareSkip({
    malId,
    ep,
    win,
    whole: job.windowSec <= 0 && job.slots.length === 0,
    total,
    fps,
    hw,
    url: src.url,
  })
  const writer = new FrameWriter()
  const sink = skip.sink(writer)
  const run = (o: Partial<Parameters<typeof decodeRun>[0]>) =>
    decodeRun({
      pl: null,
      url: src.url,
      hls: src.format === 'hls',
      hw,
      frameSet,
      tmp,
      head: [],
      counter,
      firstStart,
      fps,
      sink,
      ...o,
    })

  let decoded = 0
  try {
    if (win)
      for (const [n, c] of skip.plan.chunks.entries())
        decoded += await run({
          pl: { ...win.pl, segments: win.pl.segments.slice(c.from, c.to + 1) },
          head: n === 0 && c.from === 0 ? head : [],
          firstStart: skip.segs[c.from].start,
        })
    else decoded = await run({ seek: { start, len: windowSec } })
    for (const p of inPass) {
      const jpg = join(tmp, `p${frameSet.indexOf(p.frame) + 1}.jpg`)
      if (!existsSync(jpg)) continue
      adoptPositive(jpg, p.id, { malId, episode: ep, t: p.t }, src)
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
  const tags = await skip.finish()
  return writeSidecar({
    job,
    hw,
    alt,
    t0,
    fps,
    total,
    decoded,
    kept: writer.count,
    bytes: writer.finish(paths.episodeBin(malId, ep)),
    firstStart,
    spanSec,
    networkBytes: counter.bytes,
    skip,
    tags,
  })
}

/** Indexes one window; a failing hardware decode is retried in software. */
export const indexEpisode = (job: Job): Promise<EpisodeSidecar> =>
  withHwFallback(job, indexOnce)
