/**
 * Tests for the public release-version route.
 *
 * @module pages/api/health/__tests__/version
 */
import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'

const { version } = JSON.parse(
  readFileSync(new URL('../../../../../package.json', import.meta.url), 'utf8')
)

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'production', LOG_LEVEL: 'info' },
}))

import { GET } from '@/pages/api/health/version'

describe('GET /api/health/version', () => {
  it('reports the package.json version uncached', async () => {
    const response = await GET({
      request: new Request('http://localhost:4321/api/health/version'),
      params: {},
    } as Parameters<typeof GET>[0])

    expect(response.status).toBe(200)
    expect(response.headers.get('Cache-Control')).toBe('no-store')
    await expect(response.json()).resolves.toMatchObject({
      status: 200,
      data: { version },
    })
  })
})
