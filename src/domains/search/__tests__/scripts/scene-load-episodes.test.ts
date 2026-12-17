/**
 * The loader carries the sidecar op/ed tags onto the frames (S22).
 *
 * @module domains/search/__tests__/scripts/scene-load-episodes
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { FrameWriter } from '../../../../../scripts/scene-index/frame-store'
import {
  listEpisodes,
  readEpisode,
} from '../../../../../scripts/scene-index/load-episodes'

const dirs: string[] = []
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true })
})

const write = (ep: number, sidecarExtra: object) => {
  const dir = dirs[0] ?? mkdtempSync(join(tmpdir(), 'load-ep-'))
  if (!dirs.length) dirs.push(dir)
  mkdirSync(join(dir, 'index', '7'), { recursive: true })
  const w = new FrameWriter()
  for (const ptsMs of [1000, 20_000, 40_000, 90_000])
    w.add({ ptsMs, cl: Array(33).fill(1), phash: 1n, dhash: 2n })
  w.finish(join(dir, 'index', '7', `${ep}.bin`))
  writeFileSync(
    join(dir, 'index', '7', `${ep}.json`),
    JSON.stringify({ provider: 'hop', ...sidecarExtra })
  )
  return dir
}

describe('readEpisode', () => {
  it('tags frames inside a theme interval and leaves the rest null', () => {
    const dir = write(1, {
      tags: [{ type: 'op', startSec: 10, endSec: 50, theme: 'op1' }],
    })
    const [ref] = listEpisodes(dir)
    expect(readEpisode(ref).map((f) => f.segment)).toEqual([
      null,
      'op',
      'op',
      null,
    ])
  })

  it('leaves every frame untagged for a sidecar without tags', () => {
    const dir = write(2, {})
    const [ref] = listEpisodes(dir)
    expect(readEpisode(ref).every((f) => f.segment === null)).toBe(true)
  })
})
