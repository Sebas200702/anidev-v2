import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_BASE_URL: 'https://anidev.app',
  },
}))
vi.mock('@seo/repositories/sitemap-entities', () => ({
  sitemapEntitiesRepository: {},
}))
vi.mock('@seo/repositories/sitemap', () => ({ sitemapRepository: {} }))

import { SITEMAP_SEGMENTS } from '@seo/config'

describe('static sitemap segment', () => {
  it('lists the product landing', async () => {
    const segment = SITEMAP_SEGMENTS.find(({ name }) => name === 'static')
    expect(await segment?.getPage(1)).toContainEqual({ path: '/welcome' })
  })
})
