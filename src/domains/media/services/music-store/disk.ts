/**
 * Where the music files live on disk.
 *
 * @module domains/media/services/music-store/disk
 * @remarks
 * Same layout as the optimized images (`<sha256>` + `.meta`, unfinished work
 * as `.tmp`), in a directory and with a budget of their own, so the eviction
 * of one never empties the other.
 */
import { createHash, randomUUID } from 'node:crypto'
import {
  type FileHandle,
  mkdir,
  open,
  readFile,
  rename,
  unlink,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { env } from '@config/env'
import {
  ensureDiskTotal,
  META_SUFFIX,
  scheduleTouch,
  TEMP_SUFFIX,
  trackDiskWrite,
} from '@media/cache/media-cache'
import { MUSIC_BUDGET_BYTES } from './limits'

export interface StoredMusic {
  handle: FileHandle
  total: number
  mimeType: string
}

const musicDir = () =>
  join(env.MEDIA_CACHE_DIR ?? join(tmpdir(), 'anidev-optimized'), 'music')

const budget = () =>
  env.MEDIA_MUSIC_BUDGET_MB
    ? env.MEDIA_MUSIC_BUDGET_MB * 1024 * 1024
    : MUSIC_BUDGET_BYTES

const fileOf = (url: string) =>
  join(musicDir(), createHash('sha256').update(url).digest('hex'))

/** Writes all of `bytes` at `at`. */
export const writeAll = async (
  handle: FileHandle,
  bytes: Uint8Array,
  at: number
) => {
  let done = 0
  while (done < bytes.byteLength) {
    const { bytesWritten } = await handle.write(
      bytes,
      done,
      bytes.byteLength - done,
      at + done
    )
    done += bytesWritten
  }
}

/** Opens a finished file; `undefined` when it is not here. */
export const openStored = async (
  url: string
): Promise<StoredMusic | undefined> => {
  const file = fileOf(url)
  try {
    const meta = JSON.parse(await readFile(`${file}${META_SUFFIX}`, 'utf-8'))
    const handle = await open(file, 'r')
    const { size } = await handle.stat()
    if (size !== meta.total || typeof meta.mimeType !== 'string') {
      await handle.close()
      return undefined
    }
    scheduleTouch(file)
    return { handle, total: size, mimeType: meta.mimeType }
  } catch {
    return undefined
  }
}

/** Creates the file a file is downloaded to. */
export const createPartial = async (url: string) => {
  await mkdir(musicDir(), { recursive: true })
  const file = fileOf(url)
  const temp = `${file}.${randomUUID()}${TEMP_SUFFIX}`
  return {
    handle: await open(temp, 'w+'),
    /** Gives the finished file its name, within the budget. */
    async keep(total: number, mimeType: string) {
      const dir = musicDir()
      await ensureDiskTotal(dir)
      await writeFile(
        `${file}${META_SUFFIX}`,
        JSON.stringify({ total, mimeType })
      )
      await rename(temp, file)
      trackDiskWrite(dir, total, budget())
    },
    discard: () => unlink(temp).catch(() => {}),
  }
}
