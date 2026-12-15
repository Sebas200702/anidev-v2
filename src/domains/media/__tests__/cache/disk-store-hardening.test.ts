/**
 * Tests for orphan reclamation and the unwritable-directory backoff of the
 * optimized-image disk cache.
 *
 * @module domains/media/__tests__/cache/disk-store-hardening
 */
import { createHash } from 'node:crypto'
import { mkdtemp, readdir, rm, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))
const { warn } = vi.hoisted(() => ({ warn: vi.fn() }))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn, error: vi.fn(), debug: vi.fn() },
}))

import { resetDiskBudgetState } from '@media/cache/media-cache/disk-budget'
import {
  enforceDiskBudget,
  writeOptimizedDisk,
} from '@media/cache/media-cache/disk-store'
import { resetDiskWriteBackoff } from '@media/cache/media-cache/disk-write-backoff'
import { DISK_ORPHAN_MAX_AGE_MS } from '@media/constants'

const image = { buffer: Buffer.from('bytes'), mimeType: 'image/webp' }
let dir: string

beforeEach(async () => {
  resetDiskBudgetState()
  resetDiskWriteBackoff()
  warn.mockClear()
  dir = await mkdtemp(join(tmpdir(), 'anidev-disk-hardening-'))
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

const age = async (file: string, ms: number) => {
  const when = new Date(Date.now() - ms)
  await utimes(file, when, when)
}

describe('orphan reclamation', () => {
  it('removes stale .tmp files and .meta sidecars without bytes', async () => {
    await writeOptimizedDisk('valid', image, dir)
    const staleTmp = join(dir, 'abc.def.tmp')
    const staleMeta = join(dir, `${'0'.repeat(64)}.meta`)
    await writeFile(staleTmp, 'x')
    await writeFile(staleMeta, '{}')
    await age(staleTmp, DISK_ORPHAN_MAX_AGE_MS + 1000)
    await age(staleMeta, DISK_ORPHAN_MAX_AGE_MS + 1000)

    await enforceDiskBudget(dir, 1024 * 1024)

    const hash = createHash('sha256').update('valid').digest('hex')
    expect((await readdir(dir)).sort()).toEqual([hash, `${hash}.meta`])
  })

  it('keeps a fresh .tmp, a fresh orphan .meta and a valid pair', async () => {
    await writeOptimizedDisk('valid', image, dir)
    await writeFile(join(dir, 'fresh.uuid.tmp'), 'x')
    await writeFile(join(dir, `${'1'.repeat(64)}.meta`), '{}')

    await enforceDiskBudget(dir, 1024 * 1024)

    expect(await readdir(dir)).toHaveLength(4)
  })
})

describe('unwritable directory', () => {
  it('warns once and skips writes for two failed writes in a row', async () => {
    const blocker = join(dir, 'file')
    await writeFile(blocker, 'x')
    const unwritable = join(blocker, 'cache') // mkdir fails with ENOTDIR

    await writeOptimizedDisk('a', image, unwritable)
    await writeOptimizedDisk('b', image, unwritable)

    expect(warn).toHaveBeenCalledTimes(1)
  })
})
