import { afterEach, describe, expect, it, vi } from 'vitest'
import { readSourcePages } from '@news/services/source-pages'
import {
  isPublicAddress,
  pinnedFetch,
} from '@news/services/source-pages/pinned-fetch'
import { createPageReader } from '@news/services/source-pages/request'

vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))

const ARTICLE = 'https://animecorner.me/foo/'
const html =
  '<div class="entry-content"><p>Emi Oka joins the cast of Foo.</p></div>'
type Answer = [status: number, body?: string, location?: string]

const world = (answers: Record<string, Answer>) => {
  const asked: string[] = []
  const sleep = vi.fn(async (_: number) => {})
  const send = async (url: string) => {
    asked.push(url)
    const [status, body = '', location] = answers[url] ?? [404]
    return new Response(body, {
      status,
      headers: location ? { location } : {},
    })
  }
  return { asked, sleep, read: createPageReader({ fetch: send, sleep }) }
}
const robots = 'https://animecorner.me/robots.txt'
const signal = (url = ARTICLE) => ({
  sourceName: 'Anime Corner',
  title: 'Foo Casts Emi Oka',
  facts: {},
  url,
  publishedAt: new Date('2026-12-25'),
})

afterEach(() => vi.unstubAllEnvs())

describe('readSourcePages', () => {
  it('reads a page once robots.txt allows it, 3 seconds apart', async () => {
    const { asked, sleep, read } = world({ [ARTICLE]: [200, html] })
    const { pages } = await readSourcePages([signal()], read)

    expect(asked).toEqual([robots, ARTICLE])
    expect(sleep).toHaveBeenCalledWith(3000)
    expect(pages[0].paragraphs).toEqual([
      'Foo Casts Emi Oka',
      'Emi Oka joins the cast of Foo.',
    ])
  })

  it.each([
    'https://myanimelist.net/news/1',
    'https://evil.test/foo',
    'http://animecorner.me/foo/',
    'https://user@animecorner.me/foo/',
    'https://animecorner.me:8443/foo/',
    'https://animecorner.me.evil.test/',
    'not a url',
  ])('never asks for %s', async (url) => {
    const { asked, read } = world({})
    expect((await readSourcePages([signal(url)], read)).pages).toEqual([])
    expect(asked).toEqual([])
  })

  it.each<[string, Record<string, Answer>]>([
    ['robots.txt refuses', { [robots]: [200, 'User-agent: *\nDisallow: /'] }],
    ['robots.txt fails', { [robots]: [503] }],
    ['a hop leaves the host', { [ARTICLE]: [302, '', 'https://evil.test/'] }],
    ['a hop drops HTTPS', { [ARTICLE]: [302, '', 'http://animecorner.me/'] }],
    [
      'a hop goes where robots.txt refuses',
      {
        [robots]: [200, 'User-agent: *\nDisallow: /private'],
        [ARTICLE]: [302, '', '/private'],
        'https://animecorner.me/private': [200, html],
      },
    ],
    ['the page is too large', { [ARTICLE]: [200, 'a'.repeat(2_000_000)] }],
    ['the page is blocked', { [ARTICLE]: [403, html] }],
  ])('reads nothing when %s', async (_, answers) => {
    const { asked, read } = world(answers)
    const found = await readSourcePages([signal()], read)

    expect(found).toEqual({ pages: [], isSuspicious: false })
    expect(asked.some((url) => url.includes('evil'))).toBe(false)
    expect(asked).not.toContain('https://animecorner.me/private')
  })

  it('stays on the feeds with NEWS_PAGES=off', async () => {
    vi.stubEnv('NEWS_PAGES', 'off')
    const { asked, read } = world({ [ARTICLE]: [200, html] })
    expect((await readSourcePages([signal()], read)).pages).toEqual([])
    expect(asked).toEqual([])
  })
})

describe('pinnedFetch', () => {
  it('connects to the address it checked', async () => {
    const send = vi.fn(async () => new Response(''))
    await pinnedFetch(async () => ['93.184.216.34'], send)(ARTICLE, {})

    expect(send).toHaveBeenCalledWith(
      'https://93.184.216.34/foo/',
      expect.objectContaining({
        headers: { Host: 'animecorner.me' },
        tls: { serverName: 'animecorner.me' },
      })
    )
  })

  it('refuses a name with any private address', async () => {
    const send = vi.fn()
    const fetch = pinnedFetch(async () => ['93.184.216.34', '10.0.0.1'], send)
    await expect(fetch(ARTICLE, {})).rejects.toThrow('Refused address')
    expect(send).not.toHaveBeenCalled()
  })

  it.each(['127.0.0.1', '169.254.169.254', '192.168.1.1', '::1', 'fe80::1'])(
    'takes %s for private',
    (address) => expect(isPublicAddress(address)).toBe(false)
  )
})
