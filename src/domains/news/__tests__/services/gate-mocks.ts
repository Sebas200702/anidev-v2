/**
 * The mocks of every gate spec. Import it first: they count only for the
 * modules loaded after it.
 */
import { vi } from 'vitest'

vi.mock('@config/env', () => import('./gate-fakes'))
vi.mock('@news/repositories/news-draft/repository', async () => ({
  newsDraftRepository: (await import('./gate-fakes')).repo,
}))
vi.mock('@news/cache/page-reading/cache', () => import('./page-reading-fake'))
vi.mock('@news/cache/compose-lock/cache', () => ({
  composeLock: {
    isFirstAsk: async () => true,
    take: async () => 't',
    release: async () => {},
  },
}))
vi.mock('@ai/agents/news-writer/agent', async () => ({
  writeNewsArticle: (await import('./gate-fakes')).write,
}))
vi.mock('@news/services/composer/material', () => import('./gate-fakes'))
vi.mock('@news/services/news-artwork/service', async () => ({
  newsArtworkService: {
    options: (await import('./gate-fakes')).images,
    context: (await import('./gate-fakes')).context,
  },
}))
vi.mock('@news/services/source-pages', () => import('./gate-fakes'))
vi.mock('@ai/agents/news-author', () => import('./gate-fakes'))
vi.mock('@ai/agents/news-checker', async () => ({
  checkNewsArticle: (await import('./gate-fakes')).reading,
}))
vi.mock('@news/services/public-change/service', async () => ({
  newsPublicChange: (await import('./gate-fakes')).changed,
}))
vi.mock('@ai/agents/news-editor', async () => ({
  editSentences: (await import('./gate-fakes')).edit,
}))
vi.mock('@news/services/composer/lookups', () => ({
  lookUp: async () => ({ lines: [] }),
}))
vi.mock('@news/services/composer/research', () => ({
  research: async () => [],
}))
