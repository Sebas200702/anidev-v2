import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory, recomposeStory } from '@news/services/composer'
import {
  answer,
  draftRow,
  story,
} from '@news/__tests__/services/composer-support'
import {
  changed,
  env,
  evidence,
  images,
  reading,
  repo,
  reset,
  state,
  store,
  sure,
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

describe('the gate of a new draft', () => {
  it('pays no second reading once the daily limit is used', async () => {
    repo.publishedToday.mockResolvedValue(10)
    repo.insertDraft.mockImplementation((_, __, decide) =>
      store(decide, { ...evidence, publishedToday: 10 })
    )

    const result = await composeStory(7)

    expect(reading).not.toHaveBeenCalled()
    expect(result).toMatchObject({ isPublished: false })
    expect(state.decided.map((d) => d.code)).toEqual(['daily-limit'])
  })

  it('publishes a clean article of one outlet and clears its public pages', async () => {
    state.isAlone = true
    const result = await composeStory(7)

    expect(result).toMatchObject({ status: 'stored', isPublished: true })
    expect(changed).toHaveBeenCalledWith(expect.objectContaining({ id: 3 }))
    expect(repo.insertDraft.mock.calls[0][1].body).toContainEqual({
      type: 'artwork',
      place: 'opening',
      mediaId: 8,
    })
    expect(images).toHaveBeenCalledWith(sure)
  })

  it('holds an entry chosen among candidates, and still shows its artwork', async () => {
    const chosen = { ...sure, confidence: 0.85 }
    repo.readStory.mockResolvedValue({
      ...story(),
      type: 'announcement',
      shown: 'f',
      links: [chosen],
    })
    repo.insertDraft.mockImplementation((_, __, decide) =>
      store(decide, { ...evidence, hasSureMain: false })
    )

    expect(await composeStory(7)).toMatchObject({ isPublished: false })
    expect(images).toHaveBeenCalledWith(chosen)
    expect(reading).not.toHaveBeenCalled()
    expect(state.decided).toEqual([
      {
        code: 'no-entry',
        detail:
          'Chosen among the candidates, to be confirmed: Sousou no Frieren (anime)',
      },
    ])
  })

  it.each([undefined, 'TRUE', '1', 'yes'])(
    'waits for a person with the switch at %s',
    async (value) => {
      env.NEWS_AUTO_PUBLISH = value
      await composeStory(7)

      // No page is read for proof nobody asks for.
      expect(state.decided.map(({ code }) => code)).toEqual([
        'unconfirmed',
        'auto-off',
      ])
      expect(changed).not.toHaveBeenCalled()
    }
  )

  it.each([
    ['no-reading', () => reading.mockResolvedValue({ ok: false })],
    ['error', () => images.mockRejectedValue(new Error('down'))],
  ])('holds with %s', async (code, arrange) => {
    arrange()
    await composeStory(7)

    expect(state.decided.map((doubt) => doubt.code)).toContain(code)
    expect(changed).not.toHaveBeenCalled()
  })

  it('holds a date no fact gives', async () => {
    write.mockResolvedValue({
      ...answer,
      output: {
        ...answer.output,
        standfirst: 'It opens on March 3, 2031.',
      },
    })
    await composeStory(7)

    expect(state.decided).toContainEqual({
      code: 'flag',
      kind: 'date',
      quote: 'March 3, 2031',
    })
  })

  it('never publishes a rewrite an editor asked for', async () => {
    env.NEWS_AUTO_PUBLISH = 'true'
    repo.readStory.mockResolvedValue({
      ...story(draftRow()),
      type: 'announcement',
      shown: 'f',
      links: [sure],
    })
    repo.replaceDraft.mockImplementation(async (...args) => {
      state.decided = args[4](evidence)
      return { id: 3, slug: 'a', isPublished: false }
    })

    await recomposeStory(7)

    expect(args(repo.replaceDraft)[5]).toMatchObject({ canPublish: false })
    expect(changed).not.toHaveBeenCalled()
  })
})

const args = (mock: ReturnType<typeof vi.fn>) => mock.mock.calls[0]
