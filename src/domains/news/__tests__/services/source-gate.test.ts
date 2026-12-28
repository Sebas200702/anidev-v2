import { beforeEach, describe, expect, it, vi } from 'vitest'
import { composeStory } from '@news/services/composer'
import {
  claim,
  director,
  page,
  reading,
  readMainClaim,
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

describe('the gate of a story read on its pages', () => {
  it('gives the writer the verified claims, never the page', async () => {
    const secret = 'Kenta Ueda said a sentence of the page.'
    readSourcePages.mockResolvedValue({
      pages: [{ ...page, paragraphs: [...page.paragraphs, secret] }],
      isSuspicious: false,
    })
    await composeStory(7)

    const [input, options] = write.mock.calls[0]
    expect(JSON.stringify(input)).toContain('January 15, 2027')
    expect(JSON.stringify(input)).not.toMatch(/Kenta|will premiere on/)
    expect(options).toEqual({ fallback: 'groq' })
    expect(JSON.stringify(repo.insertDraft.mock.calls)).not.toMatch(
      /Kenta|will premiere on/
    )
    expect(reading.mock.calls[0][0].sources).toContain(`P3 ${secret}`)
  })

  it('uses the template when the draft copies eight words', async () => {
    const copied = 'It was told that the show will soon start its broadcast.'
    readSourcePages.mockResolvedValue({
      pages: [{ ...page, paragraphs: [...page.paragraphs, copied] }],
    })
    write.mockResolvedValue({
      ...supported,
      output: { ...supported.output, standfirst: `Now: ${copied}` },
    })
    await composeStory(7)

    expect(JSON.stringify(repo.insertDraft.mock.calls[0][1])).not.toContain(
      'broadcast'
    )
    expect(codes()).not.toEqual([])
  })

  it('holds when the second reader disagrees', async () => {
    reading.mockResolvedValue({
      ok: true,
      provider: 'cloudflare',
      output: { agrees: false, wrong: [1] },
    })
    await composeStory(7)
    expect(state.decided).toContainEqual(
      expect.objectContaining({
        code: 'reading',
        quote: supported.output.headline,
      })
    )
  })

  it.each([
    ['without an event', { labelled: true }],
    [
      'whose value nobody gives',
      { labelled: true, events: ['cast'], eventWork: 'Sousou no Frieren' },
    ],
  ])('leaves a story %s out, with no model', async (_, facts) => {
    state.facts = facts
    expect(await composeStory(7)).toMatchObject({ reason: 'too-few-facts' })
    for (const call of [readSourcePages, readNewsSources, readMainClaim]) {
      expect(call).not.toHaveBeenCalled()
    }
    expect(write).not.toHaveBeenCalled()
    expect(reading).not.toHaveBeenCalled()
    expect(repo.insertDraft).not.toHaveBeenCalled()
  })

  it('asks once more for a main claim that fails', async () => {
    const wrong = { ...claim, value: '2027-02-20' }
    readNewsSources.mockResolvedValue({
      main: wrong,
      claims: [wrong, director],
    })
    readMainClaim.mockResolvedValue({ claim, provider: 'groq' })
    await composeStory(7)
    expect(readMainClaim).toHaveBeenCalledOnce()
    expect(codes()).toEqual([])
  })

  it('holds a main claim that its quote does not give', async () => {
    readMainClaim.mockResolvedValue({ claim: null, provider: 'groq' })
    const wrong = { ...claim, value: '2027-02-20' }
    const more = `${page.paragraphs[1]} Its studio is Madhouse.`
    const paragraphs = [page.paragraphs[0], more]
    readSourcePages.mockResolvedValue({ pages: [{ ...page, paragraphs }] })
    const studio = {
      ...director,
      kind: 'studio' as const,
      value: 'Madhouse',
      extras: {},
      quote: 'Its studio is Madhouse',
    }
    const claims = [wrong, director, studio]
    readNewsSources.mockResolvedValue({ main: wrong, claims })
    await composeStory(7)
    expect(codes()).toContain('unconfirmed')
    expect(reading).not.toHaveBeenCalled()
  })

  it.each(['gemini', 'groq'])(
    'takes no agreement from %s, who wrote or read it',
    async (provider) => {
      reading.mockResolvedValue({
        ok: true,
        provider,
        output: { agrees: true, wrong: [] },
      })
      await composeStory(7)
      expect(codes()).toEqual(['no-reading'])
    }
  )

  it('holds a sentence that names nothing of the page', async () => {
    const standfirst = 'The series adapts a manga.'
    write.mockResolvedValue({
      ...supported,
      output: { ...supported.output, standfirst },
    })
    await composeStory(7)
    expect(state.decided).toEqual([{ code: 'unsupported', quote: standfirst }])
  })

  it('holds a main claim that is not the headline', async () => {
    readMainClaim.mockResolvedValue({ claim: null, provider: 'groq' })
    const paragraphs = ['Frieren Shows Its Cast', page.paragraphs[1]]
    readSourcePages.mockResolvedValue({ pages: [{ ...page, paragraphs }] })
    await composeStory(7)
    expect(codes()).toEqual(['unconfirmed'])
  })
})
