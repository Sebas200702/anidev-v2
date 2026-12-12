/**
 * Unit tests for the manga image egress-proxy pool.
 *
 * @module domains/manga/__tests__/services/manga-image-proxy-pool
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const envMock = vi.hoisted(() => ({
  env: {} as Record<string, string | undefined>,
}))
vi.mock('@config/env', () => ({ env: envMock.env }))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
const fs = vi.hoisted(() => ({ readFile: vi.fn() }))
vi.mock('node:fs/promises', () => fs)

const { pickProxy, penalizeProxy, resetProxyPool } = await import(
  '../../services/manga-image/proxy-pool'
)

beforeEach(() => {
  resetProxyPool()
  for (const key of Object.keys(envMock.env)) delete envMock.env[key]
  fs.readFile.mockReset()
})

describe('manga image proxy pool', () => {
  it('is empty without a proxies file', async () => {
    expect(await pickProxy()).toBeUndefined()
    expect(fs.readFile).not.toHaveBeenCalled()
  })

  it('applies the shared credentials to ip:port entries', async () => {
    envMock.env.MANGA_IMAGE_PROXIES_FILE = '/app/proxies.json'
    envMock.env.MANGA_IMAGE_PROXY_USER = 'user'
    envMock.env.MANGA_IMAGE_PROXY_PASS = 'pass'
    fs.readFile.mockResolvedValue(JSON.stringify(['1.2.3.4:8080', 'bad']))
    expect(await pickProxy()).toBe('http://user:pass@1.2.3.4:8080')
  })

  it('sets a penalized proxy aside and rotates to another', async () => {
    envMock.env.MANGA_IMAGE_PROXIES_FILE = '/app/proxies.json'
    fs.readFile.mockResolvedValue(
      JSON.stringify(['1.1.1.1:8080', '2.2.2.2:8080'])
    )
    penalizeProxy('http://1.1.1.1:8080')
    for (let i = 0; i < 10; i += 1) {
      expect(await pickProxy()).toBe('http://2.2.2.2:8080')
    }
  })

  it('falls back to direct when the file is unreadable', async () => {
    envMock.env.MANGA_IMAGE_PROXIES_FILE = '/missing.json'
    fs.readFile.mockRejectedValue(new Error('ENOENT'))
    expect(await pickProxy()).toBeUndefined()
  })
})
