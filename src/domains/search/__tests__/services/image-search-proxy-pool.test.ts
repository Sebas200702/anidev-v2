/**
 * Unit tests for image search proxy pool parsing, loading, and rotation.
 *
 * @module domains/search/__tests__/services/image-search-proxy-pool
 */

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    PROXY_POOL_URLS: undefined,
    PROXY_POOL_FILE: undefined,
  },
}))

const warnMock = vi.fn()
vi.mock('@utils/logger-util', () => ({
  logger: {
    warn: warnMock,
    error: vi.fn(),
    info: vi.fn(),
    debug: vi.fn(),
  },
}))

const { createProxyPool, loadProxyUrlsFromConfig, parseProxyLine } =
  await import('@search/services/image-search/proxy-pool')

describe('parseProxyLine', () => {
  it('parses full proxy URLs', () => {
    expect(parseProxyLine('  http://127.0.0.1:8080  ')).toBe(
      'http://127.0.0.1:8080'
    )
    expect(parseProxyLine('https://proxy.example.com:8443')).toBe(
      'https://proxy.example.com:8443'
    )
    expect(parseProxyLine('socks5://user:pass@10.0.0.1:1080')).toBe(
      'socks5://user:pass@10.0.0.1:1080'
    )
    expect(parseProxyLine('socks4://10.0.0.2:1080')).toBe(
      'socks4://10.0.0.2:1080'
    )
  })

  it('normalizes host:port and host:port:user:pass formats', () => {
    expect(parseProxyLine('192.168.1.10:3128')).toBe('http://192.168.1.10:3128')
    expect(parseProxyLine('192.168.1.10:3128:alice:secret')).toBe(
      'http://alice:secret@192.168.1.10:3128'
    )
  })

  it('ignores blank lines, comments, and malformed entries', () => {
    expect(parseProxyLine('')).toBeNull()
    expect(parseProxyLine('   ')).toBeNull()
    expect(parseProxyLine('# comment line')).toBeNull()
    expect(parseProxyLine('  # indented comment')).toBeNull()
    expect(parseProxyLine('invalid-without-port')).toBeNull()
    expect(parseProxyLine('host:notaport')).toBeNull()
  })
})

describe('loadProxyUrlsFromConfig', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('loads and deduplicates proxies from urls and filePath', () => {
    const dir = mkdtempSync(join(tmpdir(), 'proxy-pool-test-'))
    const filePath = join(dir, 'proxies.txt')
    try {
      writeFileSync(
        filePath,
        [
          '# list',
          '10.0.0.1:8080',
          '10.0.0.2:8080:u:p',
          'http://10.0.0.1:8080',
        ].join('\n'),
        'utf8'
      )

      const urls = loadProxyUrlsFromConfig({
        urls: 'http://10.0.0.1:8080, 10.0.0.3:9000',
        filePath,
      })

      expect(urls).toEqual([
        'http://10.0.0.1:8080',
        'http://10.0.0.3:9000',
        'http://u:p@10.0.0.2:8080',
      ])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('logs a warning and ignores missing proxy files', () => {
    const urls = loadProxyUrlsFromConfig({
      filePath: '/nonexistent/path/proxies.txt',
    })
    expect(urls).toEqual([])
    expect(warnMock).toHaveBeenCalledTimes(1)
  })
})

describe('createProxyPool', () => {
  it('rotates proxies in round-robin order', () => {
    const pool = createProxyPool([
      'http://p1:80',
      'http://p2:80',
      'http://p3:80',
    ])
    expect(pool.size()).toBe(3)
    expect(pool.next()).toBe('http://p1:80')
    expect(pool.next()).toBe('http://p2:80')
    expect(pool.next()).toBe('http://p3:80')
    expect(pool.next()).toBe('http://p1:80')
  })

  it('skips proxies in cooldown and resets on markSuccess', () => {
    let time = 1_000
    const pool = createProxyPool(['http://p1:80', 'http://p2:80'], {
      cooldownMs: 10_000,
      now: () => time,
    })

    pool.markFailure('http://p1:80')
    expect(pool.next()).toBe('http://p2:80')
    expect(pool.next()).toBe('http://p2:80')

    pool.markSuccess('http://p1:80')
    expect(pool.next()).toBe('http://p1:80')

    // All in cooldown -> returns earliest expiring
    pool.markFailure('http://p1:80')
    time += 1_000
    pool.markFailure('http://p2:80')
    expect(pool.next()).toBe('http://p1:80')
  })

  describe('runWithRotation', () => {
    it('calls fn(undefined) once when the pool is empty', async () => {
      const pool = createProxyPool([])
      const fn = vi.fn().mockResolvedValue('direct-ok')

      await expect(pool.runWithRotation(fn)).resolves.toBe('direct-ok')
      expect(fn).toHaveBeenCalledTimes(1)
      expect(fn).toHaveBeenCalledWith(undefined)
    })

    it('rotates through distinct proxies on retryable errors', async () => {
      const pool = createProxyPool([
        'http://p1:80',
        'http://p2:80',
        'http://p3:80',
      ])
      const seen: Array<string | undefined> = []
      const fn = vi.fn(async (proxyUrl: string | undefined) => {
        seen.push(proxyUrl)
        if (seen.length < 3) {
          throw new Error('rate limited')
        }
        return 'ok'
      })

      await expect(pool.runWithRotation(fn)).resolves.toBe('ok')
      expect(seen).toEqual(['http://p1:80', 'http://p2:80', 'http://p3:80'])
    })

    it('stops immediately on non-retryable errors', async () => {
      const pool = createProxyPool(['http://p1:80', 'http://p2:80'])
      const fn = vi.fn().mockRejectedValue(new Error('bad request'))

      await expect(
        pool.runWithRotation(fn, { shouldRotate: () => false })
      ).rejects.toThrow('bad request')
      expect(fn).toHaveBeenCalledTimes(1)
    })

    it('throws the last error after exhausting maxAttempts', async () => {
      const pool = createProxyPool([
        'http://p1:80',
        'http://p2:80',
        'http://p3:80',
      ])
      let count = 0
      const fn = vi.fn(async () => {
        count += 1
        throw new Error(`fail-${count}`)
      })

      await expect(
        pool.runWithRotation(fn, { maxAttempts: 2 })
      ).rejects.toThrow('fail-2')
      expect(fn).toHaveBeenCalledTimes(2)
    })
  })
})
