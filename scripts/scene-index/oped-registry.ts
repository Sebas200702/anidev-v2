/**
 * Per-anime registry of the op/ed themes already indexed (S22), shared by
 * every shard through `<dataDir>/oped/<malId>.json`.
 *
 * @module scripts/scene-index/oped-registry
 *
 * @remarks
 * Writes take a lock file (`<malId>.lock`, created with `wx`, stale after
 * {@link LOCK_STALE_MS}), re-read the file under the lock, merge and replace
 * it with tmp + rename, so no theme is lost when shards race. The lock only
 * guards the registry: two shards that probe a new theme at the same moment
 * both index it (a cost, not an error); the second registration then finds
 * the first one's theme by content and reuses its id.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { DATA_DIR } from './config'
import {
  decideTheme,
  type FrameHash,
  nextThemeId,
  type Theme,
} from './oped-theme'
import type { SegmentType } from './segment-skip'

const LOCK_STALE_MS = 30_000
const MAX_WAIT_MS = 20_000
/** Frames compared when a new theme is checked against the stored ones. */
const DEDUP_SAMPLE = 24

interface StoredTheme {
  id: string
  type: SegmentType
  firstEpisode: number
  frames: [string, string][]
}

const file = (dir: string, malId: number) => join(dir, 'oped', `${malId}.json`)

const parse = (raw: StoredTheme): Theme => ({
  id: raw.id,
  type: raw.type,
  firstEpisode: raw.firstEpisode,
  frames: raw.frames.map(([p, d]) => ({
    phash: BigInt(`0x${p}`),
    dhash: BigInt(`0x${d}`),
  })),
})

const hex = (v: bigint) => v.toString(16)

/** Themes registered for `malId` (empty when none). */
export const readThemes = (malId: number, dir = DATA_DIR): Theme[] => {
  const path = file(dir, malId)
  if (!existsSync(path)) return []
  try {
    return (JSON.parse(readFileSync(path, 'utf8')) as StoredTheme[]).map(parse)
  } catch {
    return [] // half-written by a crash: treated as no themes
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const withLock = async <T>(path: string, work: () => T): Promise<T> => {
  const lock = path.replace(/\.json$/, '.lock')
  mkdirSync(dirname(path), { recursive: true })
  const until = Date.now() + MAX_WAIT_MS
  for (;;) {
    try {
      writeFileSync(lock, String(process.pid), { flag: 'wx' })
      break
    } catch {
      const age = existsSync(lock) ? Date.now() - statSync(lock).mtimeMs : 0
      if (age > LOCK_STALE_MS || Date.now() > until)
        rmSync(lock, { force: true })
      else await sleep(50 + Math.random() * 100)
    }
  }
  try {
    return work()
  } finally {
    rmSync(lock, { force: true })
  }
}

const sample = (frames: FrameHash[]): FrameHash[] => {
  const step = Math.max(1, Math.floor(frames.length / DEDUP_SAMPLE))
  return frames.filter((_, i) => i % step === 0)
}

/**
 * Registers a theme found by this episode and returns its id. When a theme
 * with the same content was registered meanwhile (another shard), that id is
 * returned and nothing is added.
 */
export const registerTheme = (
  malId: number,
  type: SegmentType,
  frames: FrameHash[],
  firstEpisode: number,
  dir = DATA_DIR
): Promise<string> =>
  withLock(file(dir, malId), () => {
    const themes = readThemes(malId, dir)
    const same = decideTheme(sample(frames), themes, type)
    if (same.kind === 'known') return same.theme
    const id = nextThemeId(themes, type)
    const stored: StoredTheme[] = [
      ...themes.map((t) => ({
        id: t.id,
        type: t.type,
        firstEpisode: t.firstEpisode,
        frames: t.frames.map((f): [string, string] => [
          hex(f.phash),
          hex(f.dhash),
        ]),
      })),
      {
        id,
        type,
        firstEpisode,
        frames: frames.map((f): [string, string] => [
          hex(f.phash),
          hex(f.dhash),
        ]),
      },
    ]
    const path = file(dir, malId)
    writeFileSync(`${path}.tmp.${process.pid}`, JSON.stringify(stored))
    renameSync(`${path}.tmp.${process.pid}`, path)
    return id
  })
