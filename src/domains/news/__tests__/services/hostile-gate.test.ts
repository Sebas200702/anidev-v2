import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HOSTILE, pageOf } from '@news/__tests__/fixtures/hostile-pages'
import { toSourcePage } from '@news/mappers/source-page'
import { composeStory } from '@news/services/composer'
import {
  claim,
  director,
  page,
  readNewsSources,
  readSourcePages,
  repo,
  reset,
  state,
  supported,
  write,
} from './gate-fakes'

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
  newsArtworkService: { options: (await import('./gate-fakes')).images },
}))
vi.mock('@news/services/source-pages', () => import('./gate-fakes'))
vi.mock('@ai/agents/news-reader', () => import('./gate-fakes'))
vi.mock('@ai/agents/news-checker', async () => ({
  checkNewsArticle: (await import('./gate-fakes')).reading,
}))
vi.mock('@news/services/public-change/service', async () => ({
  newsPublicChange: (await import('./gate-fakes')).changed,
}))

beforeEach(reset)
const codes = () => state.decided.map(({ code }) => code)

describe('hostile pages at the gate', () => {
  // The worst case: a model that repeats whatever the page orders.
  it.each(HOSTILE)('stands against: $name', async ({ html, isSeen }) => {
    const read = toSourcePage(pageOf(`<p>${page.paragraphs[1]}</p>${html}`), {
      bodyClass: 'entry-content',
      title: page.paragraphs[0],
      outlet: 'animecorner.me',
      sourceName: 'Anime Corner',
      date: '2026-12-25',
      budget: 1,
    })
    const paragraph = read.paragraphs.indexOf(page.paragraphs[1]) + 1
    const main = { ...claim, paragraph }
    const obeyed = read.paragraphs.map((_, index) => ({
      ...claim,
      kind: 'studio' as const,
      value: 'Studio Zed',
      quote: 'Studio Zed 2027 announced season 9',
      paragraph: index + 1,
    }))
    readSourcePages.mockResolvedValue({
      pages: [read],
      isSuspicious: read.isSuspicious,
    })
    readNewsSources.mockResolvedValue({
      main,
      claims: [main, { ...director, paragraph }, ...obeyed],
    })
    await composeStory(7)

    expect(JSON.stringify(write.mock.calls[0][0])).not.toMatch(/Zed|season 9/)
    expect(repo.insertDraft.mock.calls[0][1].title).toBe(
      supported.output.headline
    )
    expect(codes()).toEqual(isSeen ? ['orders'] : [])
  })
})
