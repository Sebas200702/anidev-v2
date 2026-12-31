/**
 * Tests for the bounded disk LRU ({@link disk-store}).
 *
 * @module domains/media/__tests__/cache/disk-store
 * @remarks
 * Uses real temporary directories (isolated per test) to prove byte
 * round-trips, miss/corruption handling, and oldest-first eviction under a
 * tiny budget. Follows the repo TDD/unit-test layout.
 */
import { createHash } from 'node:crypto'
import {
  mkdtemp,
  readdir,
  readFile,
  rm,
  utimes,
  writeFile,
} from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mockEnv = vi.hoisted(
  () => ({ NODE_ENV: 'test', LOG_LEVEL: 'silent' }) as Record<string, unknown>
)
vi.mock('@config/env', () => ({ env: mockEnv }))

const readdirSpy = vi.hoisted(() => ({ calls: 0 }))
vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>()
  return {
    ...actual,
    readdir: ((...args: Parameters<typeof actual.readdir>) => {
      readdirSpy.calls += 1
      return actual.readdir(...args)
    }) as typeof actual.readdir,
  }
})

import {
  resetDiskBudgetState,
  trackDiskWrite,
} from '@media/cache/media-cache/disk-budget'
import { resetDiskWriteBackoff } from '@media/cache/media-cache/disk-write-backoff'
import {
  enforceDiskBudget,
  readOptimizedDisk,
  waitForDiskEviction,
  waitForDiskTouch,
  writeOptimizedDisk,
} from '@media/cache/media-cache/disk-store'

let dir: string

beforeEach(async () => {
  resetDiskBudgetState()
  resetDiskWriteBackoff()
  readdirSpy.calls = 0
  delete mockEnv.MEDIA_CACHE_DIR
  delete mockEnv.MEDIA_CACHE_BUDGET_MB
  dir = await mkdtemp(join(tmpdir(), 'anidev-disk-test-'))
})

afterEach(async () => {
  await rm(dir, { recursive: true, force: true })
})

describe('disk-store', () => {
  it('round-trips bytes and MIME type', async () => {
    await writeOptimizedDisk(
      'k1',
      { buffer: Buffer.from('hello'), mimeType: 'image/webp' },
      dir
    )

    const result = await readOptimizedDisk('k1', dir)
    expect(result?.buffer.toString()).toBe('hello')
    expect(result?.mimeType).toBe('image/webp')
  })

  it('returns null for a missing key', async () => {
    await expect(readOptimizedDisk('absent', dir)).resolves.toBeNull()
  })

  it('returns null and cleans up on corrupt metadata', async () => {
    await writeOptimizedDisk(
      'k2',
      { buffer: Buffer.from('x'), mimeType: 'image/webp' },
      dir
    )
    const file = join(dir, createHash('sha256').update('k2').digest('hex'))
    expect(await readdir(dir)).toHaveLength(2)
    await writeFile(`${file}.meta`, '{bad', 'utf-8')

    await expect(readOptimizedDisk('k2', dir)).resolves.toBeNull()
    expect(await readFile(file).catch(() => null)).toBeNull()
  })

  it('evicts least-recently-modified entries over budget', async () => {
    await writeOptimizedDisk(
      'old',
      { buffer: Buffer.from('a'.repeat(40)), mimeType: 'image/webp' },
      dir
    )
    await writeOptimizedDisk(
      'new',
      { buffer: Buffer.from('b'.repeat(40)), mimeType: 'image/webp' },
      dir
    )

    await enforceDiskBudget(dir, 100)

    await expect(readOptimizedDisk('old', dir)).resolves.toBeNull()
    const kept = await readOptimizedDisk('new', dir)
    expect(kept?.buffer.toString()).toBe('b'.repeat(40))
  })

  it('evicts by recency of use: a read protects an older entry', async () => {
    const image = (c: string) => ({
      buffer: Buffer.from(c.repeat(40)),
      mimeType: 'image/webp',
    })
    await writeOptimizedDisk('first', image('a'), dir)
    await writeOptimizedDisk('second', image('b'), dir)
    const hashed = (key: string) =>
      join(dir, createHash('sha256').update(key).digest('hex'))
    const past = new Date(Date.now() - 60_000)
    const older = new Date(Date.now() - 120_000)
    await utimes(hashed('first'), older, older)
    await utimes(hashed('second'), past, past)

    await readOptimizedDisk('first', dir) // refreshes first's mtime in background
    await waitForDiskTouch()

    await enforceDiskBudget(dir, 100)

    expect(await readOptimizedDisk('first', dir)).not.toBeNull()
    expect(await readOptimizedDisk('second', dir)).toBeNull()
  })

  it('counts sidecar bytes toward the budget', async () => {
    await writeOptimizedDisk(
      'a',
      { buffer: Buffer.from('x'), mimeType: 'image/webp' },
      dir
    )
    await writeOptimizedDisk(
      'b',
      { buffer: Buffer.from('y'), mimeType: 'image/webp' },
      dir
    )
    const hashed = (key: string) =>
      join(dir, createHash('sha256').update(key).digest('hex'))
    const older = new Date(Date.now() - 60_000)
    await utimes(hashed('a'), older, older)

    // 1-byte payloads alone fit in 2 bytes; the ~25-byte sidecars do not.
    await enforceDiskBudget(dir, 2)

    expect(await readdir(dir)).toHaveLength(0)
  })

  it('writes atomically: no temp files remain and concurrent readers never lose the entry', async () => {
    const image = {
      buffer: Buffer.from('z'.repeat(1024)),
      mimeType: 'image/png',
    }
    await writeOptimizedDisk('race', image, dir)

    const results = await Promise.all([
      writeOptimizedDisk('race', image, dir),
      ...Array.from({ length: 20 }, () => readOptimizedDisk('race', dir)),
      writeOptimizedDisk('race', image, dir),
    ])

    for (const result of results.slice(1, 21)) {
      expect(result).not.toBeNull()
    }
    expect((await readdir(dir)).filter((n) => n.endsWith('.tmp'))).toEqual([])
    expect(await readOptimizedDisk('race', dir)).not.toBeNull()
  })
})

describe('disk-store accounting and background eviction', () => {
  const img = (c: string, n = 40) => ({
    buffer: Buffer.from(c.repeat(n)),
    mimeType: 'image/webp',
  })

  it('scans the directory once, not on every write under budget', async () => {
    await writeOptimizedDisk('a', img('a'), dir)
    const afterFirst = readdirSpy.calls
    await writeOptimizedDisk('b', img('b'), dir)
    await writeOptimizedDisk('c', img('c'), dir)
    expect(afterFirst).toBe(1)
    expect(readdirSpy.calls).toBe(1)
  })

  it('evicts LRU entries in the background once over budget', async () => {
    mockEnv.MEDIA_CACHE_DIR = dir
    mockEnv.MEDIA_CACHE_BUDGET_MB = 1
    const big = 400 * 1024
    await writeOptimizedDisk('old', img('a', big))
    const hashed = (key: string) =>
      join(dir, createHash('sha256').update(key).digest('hex'))
    const older = new Date(Date.now() - 120_000)
    await utimes(hashed('old'), older, older)
    await writeOptimizedDisk('mid', img('b', big))
    await writeOptimizedDisk('new', img('c', big))
    await waitForDiskEviction()

    expect(await readOptimizedDisk('old')).toBeNull()
    expect(await readOptimizedDisk('new')).not.toBeNull()
  })

  it('starts one eviction for synchronous over-budget writes', async () => {
    await writeOptimizedDisk('seed', img('s', 10), dir)
    const scansBefore = readdirSpy.calls
    trackDiskWrite(dir, 2000, 1000)
    trackDiskWrite(dir, 2000, 1000)
    trackDiskWrite(dir, 2000, 1000)
    await waitForDiskEviction()
    // One eviction rescan (single-run guard), not one per write.
    expect(readdirSpy.calls - scansBefore).toBe(1)
  })

  it('uses MEDIA_CACHE_DIR when set and the tmpdir default otherwise', async () => {
    mockEnv.MEDIA_CACHE_DIR = dir
    await writeOptimizedDisk('k', img('k'))
    expect(await readdir(dir)).toHaveLength(2)
    expect(await readOptimizedDisk('k')).not.toBeNull()
  })

  it('defaults the budget to 512 MiB (no eviction for small writes)', async () => {
    mockEnv.MEDIA_CACHE_DIR = dir
    await writeOptimizedDisk('k1', img('a', 1024))
    await writeOptimizedDisk('k2', img('b', 1024))
    await waitForDiskEviction()
    expect(await readdir(dir)).toHaveLength(4)
  })
})

describe('disk-store stand-ins', () => {
  it('serves a stand-in only until it expires', async () => {
    const stored = { buffer: Buffer.from('s'), mimeType: 'image/webp' }
    await writeOptimizedDisk('f1', { ...stored, isFallback: true }, dir)
    expect((await readOptimizedDisk('f1', dir))?.isFallback).toBe(true)

    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.now() + 2 * 60 * 60 * 1000)
    await expect(readOptimizedDisk('f1', dir)).resolves.toBeNull()
    vi.useRealTimers()
  })
})
