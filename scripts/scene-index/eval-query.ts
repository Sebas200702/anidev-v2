/**
 * Loads the saved query frames and computes their descriptors under every
 * trim mode (trace.moe pipeline: fit in 320x320, optional border cut).
 *
 * @module scripts/scene-index/eval-query
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { computeQueryHashes } from '@lib/image-hash'
import {
  colorLayout,
  cutBorders,
  frameHashes,
  type CropBox,
} from '@lib/scene-fingerprint'
import sharp from 'sharp'
import { DATA_DIR } from './config'
import type { QueryDescriptor } from './eval-distance'
import type { QueryTruth } from './types'

/** `off` hashes the fitted frame, `cut` removes black bars, `hashTrim` is `computeQueryHashes`. */
export type TrimMode = 'off' | 'cut' | 'hashTrim'

export interface LoadedQuery {
  truth: QueryTruth
  /** Descriptors per trim mode; `hashTrim` has its variants as alternatives. */
  desc: Record<TrimMode, QueryDescriptor[]>
  /** Near-uniform query image (`computeQueryHashes().lowInformation`). */
  lowInformation: boolean
}

const split = (h: bigint) => ({
  hi: Number(h >> 32n),
  lo: Number(h & 0xffffffffn),
})

const crop = (d: Uint8Array, w: number, b: CropBox): Uint8Array => {
  const out = new Uint8Array(b.width * b.height * 3)
  for (let y = 0; y < b.height; y++) {
    const from = ((b.top + y) * w + b.left) * 3
    out.set(d.subarray(from, from + b.width * 3), y * b.width * 3)
  }
  return out
}

const describeFrame = async (
  data: Uint8Array,
  w: number,
  h: number
): Promise<QueryDescriptor> => {
  const hs = await frameHashes(data, w, h)
  const p = split(hs.phash)
  const d = split(hs.dhash)
  return {
    cl: colorLayout(data, w, h),
    phashHi: p.hi,
    phashLo: p.lo,
    dhashHi: d.hi,
    dhashLo: d.lo,
  }
}

/** Descriptors of one query image under the three trim modes. */
export const describeQuery = async (bytes: Uint8Array) => {
  const { data, info } = await sharp(bytes)
    .rotate()
    .resize(320, 320, { fit: 'inside' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const raw = new Uint8Array(data)
  const box = cutBorders(raw, info.width, info.height)
  const cut =
    box.width === info.width && box.height === info.height
      ? raw
      : crop(raw, info.width, box)
  const qh = await computeQueryHashes(bytes)
  const trimmed = qh.variants.map((v) => {
    const p = split(v.phash)
    const d = split(v.dhash)
    return {
      cl: [] as number[],
      phashHi: p.hi,
      phashLo: p.lo,
      dhashHi: d.hi,
      dhashLo: d.lo,
    }
  })
  return {
    desc: {
      off: [await describeFrame(raw, info.width, info.height)],
      cut: [await describeFrame(cut, box.width, box.height)],
      hashTrim: trimmed,
    },
    lowInformation: qh.lowInformation,
  }
}

/** Reads every `queries/<kind>/*.json` with its image. */
export const loadQueries = async (dir = DATA_DIR): Promise<LoadedQuery[]> => {
  const out: LoadedQuery[] = []
  for (const kind of ['positive', 'negative'])
    for (const f of existsSync(join(dir, 'queries', kind))
      ? readdirSync(join(dir, 'queries', kind))
      : [])
      if (f.endsWith('.json')) {
        const truth = JSON.parse(
          readFileSync(join(dir, 'queries', kind, f), 'utf8')
        ) as QueryTruth
        const jpg = join(dir, 'queries', kind, f.replace(/\.json$/, '.jpg'))
        if (!existsSync(jpg)) continue
        out.push({ truth, ...(await describeQuery(readFileSync(jpg))) })
      }
  return out
}
