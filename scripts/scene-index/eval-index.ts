/**
 * In-memory scene index of the evaluator (typed arrays) and its subsampling.
 *
 * @module scripts/scene-index/eval-index
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { DATA_DIR } from './config'
import { RECORD_BYTES } from './frame-store'
import type { EpisodeSidecar } from './types'

/** One indexed episode (the `file` of a row). */
export interface IndexFile {
  malId: number
  episode: number
  kind: EpisodeSidecar['kind']
  windowSec: number
}

/** Rows of all episodes, column-wise. 64-bit hashes are split in two u32. */
export interface SceneIndex {
  files: IndexFile[]
  n: number
  file: Uint32Array
  ptsMs: Uint32Array
  /** 33 bytes per row. */
  cl: Uint8Array
  phashHi: Uint32Array
  phashLo: Uint32Array
  dhashHi: Uint32Array
  dhashLo: Uint32Array
}

const alloc = (files: IndexFile[], n: number): SceneIndex => ({
  files,
  n,
  file: new Uint32Array(n),
  ptsMs: new Uint32Array(n),
  cl: new Uint8Array(n * 33),
  phashHi: new Uint32Array(n),
  phashLo: new Uint32Array(n),
  dhashHi: new Uint32Array(n),
  dhashLo: new Uint32Array(n),
})

/** Loads every finished episode (binary + sidecar) under `dir`. */
export const loadIndex = (dir = DATA_DIR): SceneIndex => {
  const root = join(dir, 'index')
  const bins: { meta: IndexFile; buf: Buffer }[] = []
  for (const mal of existsSync(root) ? readdirSync(root) : [])
    for (const f of readdirSync(join(root, mal)))
      if (f.endsWith('.json')) {
        const meta = JSON.parse(
          readFileSync(join(root, mal, f), 'utf8')
        ) as EpisodeSidecar
        const bin = join(root, mal, f.replace(/\.json$/, '.bin'))
        if (!existsSync(bin)) continue
        bins.push({
          meta: {
            malId: meta.malId,
            episode: meta.episode,
            kind: meta.kind,
            windowSec: meta.windowSec,
          },
          buf: readFileSync(bin),
        })
      }
  const total = bins.reduce(
    (s, b) => s + Math.floor(b.buf.length / RECORD_BYTES),
    0
  )
  const ix = alloc(
    bins.map((b) => b.meta),
    total
  )
  let r = 0
  for (const [fi, { buf }] of bins.entries())
    for (let at = 0; at + RECORD_BYTES <= buf.length; at += RECORD_BYTES, r++) {
      ix.file[r] = fi
      ix.ptsMs[r] = buf.readUInt32LE(at)
      ix.cl.set(buf.subarray(at + 4, at + 37), r * 33)
      ix.phashLo[r] = buf.readUInt32LE(at + 37)
      ix.phashHi[r] = buf.readUInt32LE(at + 41)
      ix.dhashLo[r] = buf.readUInt32LE(at + 45)
      ix.dhashHi[r] = buf.readUInt32LE(at + 49)
    }
  return ix
}

/** New index with only the rows at `rows` (in order). */
export const pick = (ix: SceneIndex, rows: number[]): SceneIndex => {
  const out = alloc(ix.files, rows.length)
  rows.forEach((s, i) => {
    out.file[i] = ix.file[s]
    out.ptsMs[i] = ix.ptsMs[s]
    out.cl.set(ix.cl.subarray(s * 33, s * 33 + 33), i * 33)
    out.phashHi[i] = ix.phashHi[s]
    out.phashLo[i] = ix.phashLo[s]
    out.dhashHi[i] = ix.dhashHi[s]
    out.dhashLo[i] = ix.dhashLo[s]
  })
  return out
}

/**
 * Keeps the first stored frame of each `1/fps` s bucket per episode
 * (`fps = null` keeps every stored frame: the trace.moe passthrough).
 */
export const subsample = (ix: SceneIndex, fps: number | null): SceneIndex => {
  if (fps === null) return ix
  const step = 1000 / fps
  const rows: number[] = []
  let lastFile = -1
  let lastBucket = -1
  for (let r = 0; r < ix.n; r++) {
    const bucket = Math.floor(ix.ptsMs[r] / step)
    if (ix.file[r] !== lastFile || bucket !== lastBucket) rows.push(r)
    lastFile = ix.file[r]
    lastBucket = bucket
  }
  return pick(ix, rows)
}
