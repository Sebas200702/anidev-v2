// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'

vi.mock('@config/env')
vi.mock('@components/confirm', () => ({
  confirmAction: () => Promise.resolve('confirm'),
}))
vi.mock('@components/toaster', () => ({ toast: vi.fn() }))
const shell = vi.hoisted(() => ({ value: null as unknown }))
vi.mock('@utils/client-session', () => ({
  loadClientShell: () => Promise.resolve(shell.value),
  readCachedShell: () => shell.value,
}))

import { SYNC_MODE_KEY } from '@settings/constants'
import {
  fetchAccountItems,
  resetAccountCache,
} from '@search/components/continue-shelf/account'
import {
  hydrateContinue,
  initContinueShelf,
} from '@search/components/continue-shelf/script'
import { renderContinue } from '@search/components/continue-shelf/render'
import { resetEpisodeStills } from '@search/components/continue-shelf/episode-still'
import { resetNextChapters } from '@search/components/continue-shelf/next-chapter'
import { resolveLocalItems } from '@search/components/continue-shelf/resolve'
import {
  getContinueRails,
  readContinueMode,
} from '@search/components/continue-shelf/mode'
import {
  hasAdultGenre,
  isParentalFilterOn,
} from '@search/components/continue-shelf/parental'
import { anime, manga, SECTION_HTML } from './support'

let storage: Storage
const NOW = 1_700_000_000_000

const json = (body: unknown, status = 200) =>
  Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    })
  )

/** Public routes + the account list, as the server answers them. */
const server = (account: unknown[] = []) =>
  vi.fn((url: string) => {
    if (url === '/api/user/continue') return json({ data: account })
    // The removal of a title (and its undo) is accepted.
    if (url.startsWith('/api/user/continue?')) return json({ data: {} })
    if (/\/episodes\?/.test(url)) return json({ data: [] })
    const [, kind, id] = /\/api\/(anime|manga)\/(\d+)$/.exec(url) ?? []
    return kind
      ? json({
          data: { title: `${kind} ${id}`, imageUrl: `/img/${kind}/${id}` },
        })
      : json({}, 404)
  })

const setMode = (mode: string) =>
  storage.setItem(
    'anidev:settings',
    JSON.stringify({ home: { continue: mode } })
  )

const localAnime = (id: number, seconds: number, updatedAt = NOW) => ({
  [`${id}:3`]: { seconds, duration: 1000, updatedAt },
})
const writeLocal = (userId: string | null = null) => {
  const scope = userId ? `user:${userId}` : 'guest'
  storage.setItem(
    `anidev:player:progress:${scope}`,
    JSON.stringify({ ...localAnime(1, 300) })
  )
  storage.setItem(
    `anidev:manga:progress-meta:${scope}:api:7:9`,
    JSON.stringify({
      mangaId: 7,
      source: 'api',
      chapterId: '9',
      chapterNumber: 2,
      page: 2,
      pageCount: 10,
      updatedAt: NOW - 1000,
    })
  )
}
const must = <T>(value: T | null | undefined): T => {
  if (value == null) throw new Error('expected value to be present')
  return value
}
const root = () =>
  must(document.querySelector<HTMLElement>('[data-home-section="continue"]'))
const titles = (rail?: string) =>
  [
    ...root().querySelectorAll(
      `${rail ? `[data-continue-rail="${rail}"] ` : ''}[data-continue-title]`
    ),
  ].map((node) => node.textContent)

beforeEach(() => {
  storage = installEnumerableStorage()
  shell.value = null
  resetAccountCache()
  resetEpisodeStills()
  resetNextChapters()
  document.body.innerHTML = SECTION_HTML
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('hydrateContinue', () => {
  it('stays hidden when there is nothing to continue', async () => {
    expect(await hydrateContinue(server())).toBe(false)
    expect(root().hidden).toBe(true)
  })

  it('does nothing without the section on the page', async () => {
    document.body.innerHTML = ''
    expect(await hydrateContinue(server())).toBe(false)
  })

  it('shows a guest the device entries together, newest first', async () => {
    writeLocal()
    const fetchImpl = server()
    expect(await hydrateContinue(fetchImpl)).toBe(true)
    expect(root().hidden).toBe(false)
    expect(titles('all')).toEqual(['anime 1', 'manga 7'])
    expect(titles('anime')).toEqual([])
    expect(fetchImpl).not.toHaveBeenCalledWith(
      '/api/user/continue',
      expect.anything()
    )
    const card = must(root().querySelector('[data-continue-rail="all"] a'))
    expect(card.getAttribute('href')).toBe('/anime/1/episode/3')
    expect(
      root()
        .querySelector('[data-continue-rail="all"] [role=progressbar]')
        ?.getAttribute('aria-valuenow')
    ).toBe('30')
  })

  it('merges the account for a signed-in viewer; newest wins, device-only kept', async () => {
    writeLocal('u')
    shell.value = { user: { id: 'u' } }
    const fetchImpl = server([
      anime(1, {
        title: 'Account anime',
        updatedAt: '2026-12-02T10:00:00.000Z',
      }),
      manga(8, { title: 'Account manga' }),
    ])
    await hydrateContinue(fetchImpl)
    expect(titles('all')).toEqual(['Account anime', 'Account manga', 'manga 7'])
    // The account already covers anime 1: its title is not fetched again.
    expect(fetchImpl).not.toHaveBeenCalledWith('/api/anime/1')
    // Account page seeded for the reader of this device.
    expect(storage.getItem('anidev:manga:progress:user:u:api:8:42')).toBe('6')
  })

  it('uses the device entry when it is newer than the account one', async () => {
    writeLocal('u')
    shell.value = { user: { id: 'u' } }
    await hydrateContinue(
      server([
        anime(1, {
          title: 'Stale',
          updatedAt: new Date(NOW - 99999).toISOString(),
        }),
      ])
    )
    expect(titles('all')).toContain('anime 1')
    expect(titles('all')).not.toContain('Stale')
  })

  it('uses only the device when signed in with sync off', async () => {
    writeLocal('u')
    storage.setItem(SYNC_MODE_KEY, 'off')
    shell.value = { user: { id: 'u' } }
    const fetchImpl = server([anime(5)])
    await hydrateContinue(fetchImpl)
    expect(titles('all')).toEqual(['anime 1', 'manga 7'])
    expect(fetchImpl).not.toHaveBeenCalledWith(
      '/api/user/continue',
      expect.anything()
    )
  })

  it('fills the length chip of episode cards only', async () => {
    writeLocal()
    await hydrateContinue(server())
    const chips = [
      ...root().querySelectorAll<HTMLElement>(
        '[data-continue-rail="all"] [data-continue-duration]'
      ),
    ]
    expect(chips.map((chip) => [chip.hidden, chip.textContent])).toEqual([
      [false, '17 min'],
      [true, ''],
    ])
  })

  it('draws chapters as tiles in a rail that can mix, as rows alone', async () => {
    writeLocal()
    const drawnBy = (rail: string) => {
      const card = root().querySelector(
        `[data-continue-rail="${rail}"] [data-continue-card="manga"]`
      )
      return [
        card?.getAttribute('data-drawn'),
        card?.querySelector('img')?.getAttribute('src'),
      ]
    }
    for (const template of root().querySelectorAll('template')) {
      template.content.firstElementChild?.setAttribute(
        'data-drawn',
        template.dataset.continueTemplate ?? ''
      )
    }
    await hydrateContinue(server())
    const [tile, saved] = drawnBy('all')
    expect(tile).toBe('manga')
    setMode('separately')
    await hydrateContinue(server())
    const [row, cover] = drawnBy('manga')
    expect(row).toBe('manga-row')
    expect(cover).toContain('cover')
    expect(saved).toBeTruthy()
  })

  it('drops finished titles', async () => {
    storage.setItem(
      'anidev:player:progress:guest',
      JSON.stringify(localAnime(1, 990))
    )
    expect(await hydrateContinue(server())).toBe(false)
    expect(root().hidden).toBe(true)
  })

  it('shows two rails when separately', async () => {
    writeLocal()
    setMode('separately')
    await hydrateContinue(server())
    expect(titles('anime')).toEqual(['anime 1'])
    expect(titles('manga')).toEqual(['manga 7'])
    expect(titles('all')).toEqual([])
    expect(
      must(root().querySelector<HTMLElement>('[data-continue-rail="all"]'))
        .hidden
    ).toBe(true)
  })

  it('shows only anime or only manga, and reads nothing of the other', async () => {
    writeLocal('u')
    shell.value = { user: { id: 'u' } }
    setMode('anime')
    const fetchImpl = server([manga(8)])
    await hydrateContinue(fetchImpl)
    expect(titles()).toEqual(['anime 1'])
    expect(fetchImpl).not.toHaveBeenCalledWith('/api/manga/7')
    setMode('manga')
    await hydrateContinue(fetchImpl)
    expect(titles('manga')).toEqual(['Manga 8', 'manga 7'])
    expect(titles('anime')).toEqual([])
  })

  it('draws nothing and fetches or reads nothing when off', async () => {
    writeLocal('u')
    shell.value = { user: { id: 'u' } }
    setMode('off')
    const fetchImpl = server([anime(5)])
    const getItem = vi.fn((key: string) => storage.getItem(key))
    vi.stubGlobal('localStorage', { getItem })
    expect(await hydrateContinue(fetchImpl)).toBe(false)
    expect(fetchImpl).not.toHaveBeenCalled()
    expect(getItem).not.toHaveBeenCalledWith('anidev:player:progress:guest')
    expect(root().hidden).toBe(true)
  })

  it('hydrates on each page load until disposed', async () => {
    writeLocal()
    vi.stubGlobal('fetch', server())
    const dispose = initContinueShelf()
    document.dispatchEvent(new Event('astro:page-load'))
    await vi.waitFor(() => expect(root().hidden).toBe(false))
    dispose()
  })
})

describe('mode', () => {
  it('defaults to together and ignores unknown values', () => {
    expect(readContinueMode()).toBe('together')
    setMode('weird')
    expect(readContinueMode()).toBe('together')
    setMode('manga')
    expect(readContinueMode()).toBe('manga')
  })

  it('lists the rails of each mode', () => {
    expect(getContinueRails('together').map(({ id }) => id)).toEqual(['all'])
    expect(getContinueRails('separately').map(({ id }) => id)).toEqual([
      'anime',
      'manga',
    ])
    expect(getContinueRails('anime').map(({ id }) => id)).toEqual(['anime'])
    expect(getContinueRails('manga').map(({ id }) => id)).toEqual(['manga'])
    expect(getContinueRails('off')).toEqual([])
  })
})

describe('account and resolve', () => {
  it('ignores a failing, malformed or rejected account answer', async () => {
    expect(await fetchAccountItems(() => json({}, 401))).toEqual([])
    expect(await fetchAccountItems(() => json({ data: 'x' }))).toEqual([])
    expect(
      await fetchAccountItems(() =>
        json({ data: [1, null, { kind: 'x' }, anime(1)] })
      )
    ).toEqual([anime(1)])
    resetAccountCache()
    expect(
      await fetchAccountItems(() => Promise.reject(new Error('offline')))
    ).toEqual([])
  })

  it('memoizes account items for 60s and refetches after TTL or reset', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    const fetchImpl = vi.fn(() => json({ data: [anime(1)] }))

    expect(await fetchAccountItems(fetchImpl)).toEqual([anime(1)])
    expect(await fetchAccountItems(fetchImpl)).toEqual([anime(1)])
    expect(fetchImpl).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(60_001)
    expect(await fetchAccountItems(fetchImpl)).toEqual([anime(1)])
    expect(fetchImpl).toHaveBeenCalledTimes(2)

    resetAccountCache()
    expect(await fetchAccountItems(fetchImpl)).toEqual([anime(1)])
    expect(fetchImpl).toHaveBeenCalledTimes(3)
  })

  it('leaves out titles that cannot be resolved', async () => {
    const answers: Record<string, () => Promise<Response>> = {
      '/api/anime/1': () => json({ data: { title: 5 } }),
      '/api/anime/2': () => Promise.reject(new Error('offline')),
      '/api/anime/3': () => json({ data: { title: 'Ok' } }),
      '/api/manga/4': () => json({}, 500),
    }
    const items = await resolveLocalItems(
      {
        anime: [1, 2, 3].map((malId) => ({
          malId,
          number: 1,
          seconds: 5,
          duration: 0,
          updatedAt: 1,
        })),
        manga: [
          {
            mangaId: 4,
            source: 'api',
            chapterId: '1',
            chapterNumber: null,
            page: 0,
            pageCount: 3,
            updatedAt: 1,
          },
        ],
      },
      (url) => answers[url]()
    )
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({
      title: 'Ok',
      posterUrl: null,
      durationSeconds: null,
    })
  })
})

describe('renderContinue', () => {
  it('skips a catalog without its template', () => {
    document.body.innerHTML = SECTION_HTML.replace(
      /<template data-continue-template="manga">[\s\S]*?<\/template>/,
      ''
    )
    expect(
      renderContinue(
        root(),
        [manga(1)],
        [{ id: 'all', kinds: ['anime', 'manga'] }]
      )
    ).toBe(false)
    expect(root().hidden).toBe(true)
  })

  it('replaces the cards of a previous render', () => {
    const rails = [{ id: 'all', kinds: ['anime', 'manga'] }] as const
    renderContinue(root(), [anime(1), anime(2)], rails)
    renderContinue(root(), [anime(3)], rails)
    expect(titles('all')).toEqual(['Anime 3'])
  })

  it('sets data-title-en/ja and applies the active title language on render', () => {
    const rails = [{ id: 'all', kinds: ['anime', 'manga'] }] as const
    document.documentElement.dataset.titleLang = 'en'
    renderContinue(
      root(),
      [
        anime(1, {
          title: 'Sousou no Frieren',
          titleEnglish: "Frieren: Beyond Journey's End",
          titleJapanese: '葬送のフリーレン',
        }),
      ],
      rails
    )
    const node = root().querySelector<HTMLElement>('[data-continue-title]')
    expect(node?.dataset.titleEn).toBe("Frieren: Beyond Journey's End")
    expect(node?.dataset.titleJa).toBe('葬送のフリーレン')
    expect(node?.textContent).toBe("Frieren: Beyond Journey's End")
    delete document.documentElement.dataset.titleLang
  })

  it('preserves titleEnglish and titleJapanese from local detail fetches', async () => {
    const items = await resolveLocalItems(
      {
        anime: [
          { malId: 52991, number: 1, seconds: 10, duration: 100, updatedAt: 1 },
        ],
        manga: [
          {
            mangaId: 126287,
            source: 'api',
            chapterId: '1',
            chapterNumber: 1,
            page: 0,
            pageCount: 10,
            updatedAt: 1,
          },
        ],
      },
      (url) =>
        url.includes('/episodes')
          ? json({ data: [] })
          : json({
              data: {
                title: 'Sousou no Frieren',
                titleEnglish: "Frieren: Beyond Journey's End",
                titleJapanese: '葬送のフリーレン',
              },
            })
    )
    expect(items).toHaveLength(2)
    for (const item of items) {
      expect(item).toMatchObject({
        titleEnglish: "Frieren: Beyond Journey's End",
        titleJapanese: '葬送のフリーレン',
      })
    }
  })
})

describe('episode thumbnail', () => {
  const entry = {
    malId: 9,
    number: 150,
    seconds: 5,
    duration: 100,
    updatedAt: 1,
  }
  const answers = (episodes: unknown) => (url: string) =>
    url === '/api/anime/9'
      ? json({ data: { title: 'Nine', imageUrl: '/poster/9' } })
      : json({ data: episodes })

  it('uses the episode still from the public episode list for a guest', async () => {
    const fetchImpl = vi.fn(
      answers([
        {
          id: 1,
          number: 149,
          title: 'Before',
          imageUrl: '/media/episode/1/thumbnail?r=2',
        },
        {
          id: 77,
          number: 150,
          title: 'The one',
          imageUrl: '/media/episode/77/thumbnail?r=2',
        },
      ])
    )
    const [item] = await resolveLocalItems(
      { anime: [entry], manga: [] },
      fetchImpl
    )
    expect(item).toMatchObject({
      episodeId: 77,
      episodeTitle: 'The one',
      thumbnailUrl: '/media/episode/77/thumbnail?r=2',
      posterUrl: '/poster/9',
    })
    // The page that holds episode 150, one request for the anime.
    expect(fetchImpl).toHaveBeenCalledWith(
      '/api/anime/9/episodes?page=2&limit=100'
    )
    await resolveLocalItems({ anime: [entry], manga: [] }, fetchImpl)
    expect(fetchImpl).toHaveBeenCalledTimes(3)
  })

  it('falls back to the poster when the episode has no still or cannot be found', async () => {
    for (const episodes of [
      [],
      [{ id: 5, number: 150, title: 7, imageUrl: 3 }],
    ]) {
      resetEpisodeStills()
      const [item] = await resolveLocalItems(
        { anime: [entry], manga: [] },
        answers(episodes)
      )
      expect(item).toMatchObject({ thumbnailUrl: '/poster/9' })
    }
    resetEpisodeStills()
    const [failed] = await resolveLocalItems(
      { anime: [entry], manga: [] },
      (url) =>
        url.includes('/episodes')
          ? json({}, 500)
          : json({ data: { title: 'Nine' } })
    )
    expect(failed).toMatchObject({ episodeId: 0, thumbnailUrl: null })
  })

  it('swaps the image for the poster when it fails to load', () => {
    renderContinue(
      root(),
      [anime(1, { thumbnailUrl: '/media/episode/101/thumbnail?r=2' })],
      [{ id: 'all', kinds: ['anime'] }]
    )
    const image = must(
      root().querySelector<HTMLImageElement>('[data-continue-image]')
    )
    expect(image.getAttribute('src')).toBe('/media/episode/101/thumbnail?r=2')
    image.dispatchEvent(new Event('error'))
    expect(image.getAttribute('src')).toBe('/poster/1')
  })

  it('has no swap when there is no distinct fallback', () => {
    renderContinue(
      root(),
      [anime(1, { thumbnailUrl: '/poster/1' })],
      [{ id: 'all', kinds: ['anime'] }]
    )
    const image = must(
      root().querySelector<HTMLImageElement>('[data-continue-image]')
    )
    image.dispatchEvent(new Event('error'))
    expect(image.getAttribute('src')).toBe('/poster/1')
  })
})

describe('manga image', () => {
  const entry = {
    mangaId: 7,
    source: 'api',
    chapterId: '9',
    chapterNumber: 2,
    page: 3,
    pageCount: 10,
    updatedAt: 1,
  }
  const answer = () => json({ data: { title: 'Seven', imageUrl: '/x' } })

  it('asks the page-thumb route with source, chapter and page', async () => {
    const [item] = await resolveLocalItems(
      { anime: [], manga: [entry] },
      answer
    )
    expect(item).toMatchObject({
      pageImageUrl: '/api/manga/7/page-thumb?source=api&chapter=9&page=3',
      coverUrl: '/media/manga/7/cover/large?r=2',
    })
  })

  it('shows the cover for an entry that lacks the page params', async () => {
    const [item] = await resolveLocalItems(
      { anime: [], manga: [{ ...entry, source: '' }] },
      answer
    )
    expect(item).toMatchObject({ pageImageUrl: null })
    renderContinue(root(), [item], [{ id: 'all', kinds: ['manga'] }])
    expect(
      root().querySelector('[data-continue-image]')?.getAttribute('src')
    ).toBe('/media/manga/7/cover/large?r=2')
  })

  it('draws the cover, not the saved page; account entries derive it', () => {
    renderContinue(
      root(),
      [manga(2, { coverUrl: null })],
      [{ id: 'all', kinds: ['anime', 'manga'] }]
    )
    const image = must(
      root().querySelector<HTMLImageElement>('[data-continue-image]')
    )
    expect(image.getAttribute('src')).toBe('/media/manga/2/cover/large?r=2')
  })

  it('writes a chapter tile in two lines and letters its spine', () => {
    const template = must(
      root().querySelector<HTMLTemplateElement>(
        'template[data-continue-template="manga"]'
      )
    )
    template.innerHTML = `<article data-continue-card="manga">
      <span data-continue-spine></span><h3 data-continue-title></h3>
      <p data-continue-meta><span data-continue-label></span><span data-continue-detail></span></p>
    </article>`
    renderContinue(
      root(),
      [manga(2)],
      [{ id: 'all', kinds: ['anime', 'manga'] }]
    )
    const text = (hook: string) =>
      root().querySelector(`[data-continue-rail="all"] [data-continue-${hook}]`)
        ?.textContent
    expect([text('spine'), text('label'), text('detail')]).toEqual([
      'Manga 2',
      'Chapter 12',
      'Page 7 of 20',
    ])
  })
})

describe('parental floor on device entries', () => {
  const adult = (url: string) =>
    /\/episodes\?/.test(url)
      ? json({ data: [] })
      : json({
          data: { title: 'Adult', imageUrl: '/x', genres: ['Hentai', 'Drama'] },
        })
  const anime = { malId: 9, number: 1, seconds: 5, duration: 100, updatedAt: 1 }
  const manga = {
    mangaId: 4,
    source: 'api',
    chapterId: '1',
    chapterNumber: 1,
    page: 0,
    pageCount: 5,
    updatedAt: 1,
  }

  it('hides adult titles when the filter is on and shows them when it is off', async () => {
    const entries = { anime: [anime], manga: [manga] }
    const fetchImpl = (url: string) =>
      url.startsWith('/api/manga')
        ? json({ data: { title: 'M', genres: ['Erotica'] } })
        : adult(url)
    expect(
      await resolveLocalItems(entries, fetchImpl, { hideAdult: true })
    ).toEqual([])
    expect(
      await resolveLocalItems(entries, fetchImpl, { hideAdult: false })
    ).toHaveLength(2)
    expect(await resolveLocalItems(entries, fetchImpl)).toHaveLength(2)
  })

  it('keeps ordinary titles and tolerates missing genres', async () => {
    const items = await resolveLocalItems(
      { anime: [anime], manga: [] },
      (url) =>
        /\/episodes\?/.test(url)
          ? json({ data: [] })
          : json({ data: { title: 'Fine', genres: ['Drama', 5] } }),
      { hideAdult: true }
    )
    expect(items).toHaveLength(1)
    const bare = await resolveLocalItems(
      { anime: [{ ...anime, malId: 10 }], manga: [] },
      (url) =>
        /\/episodes\?/.test(url)
          ? json({ data: [] })
          : json({ data: { title: 'Bare' } }),
      { hideAdult: true }
    )
    expect(bare).toHaveLength(1)
  })

  it('hides an adult local entry on the page without touching storage', async () => {
    storage.setItem(
      'anidev:player:progress:guest',
      JSON.stringify({ '9:1': { seconds: 5, duration: 100, updatedAt: NOW } })
    )
    const before = storage.getItem('anidev:player:progress:guest')
    expect(await hydrateContinue(adult)).toBe(false)
    expect(root().hidden).toBe(true)
    expect(storage.getItem('anidev:player:progress:guest')).toBe(before)
  })

  it('knows the genres of each catalog', () => {
    expect(hasAdultGenre('anime', ['Hentai'])).toBe(true)
    expect(hasAdultGenre('anime', ['Erotica'])).toBe(false)
    expect(hasAdultGenre('manga', ['Erotica'])).toBe(true)
    expect(isParentalFilterOn()).toBe(true)
  })
})

describe('removing a title', () => {
  const remove = (title: string) =>
    must(
      [...root().querySelectorAll<HTMLElement>('[data-continue-card]')]
        .find((card) => card.textContent?.includes(title))
        ?.querySelector<HTMLButtonElement>('[data-continue-dismiss]')
    ).click()
  const emptied = () =>
    vi.waitFor(() => expect(root().textContent).not.toContain('anime 1'))

  it('keeps a guest removal until there is newer progress', async () => {
    writeLocal()
    await hydrateContinue(server())
    remove('anime 1')
    await emptied()
    expect(titles('all')).toEqual(['manga 7'])

    document.body.innerHTML = SECTION_HTML
    await hydrateContinue(server())
    expect(titles('all')).toEqual(['manga 7'])

    storage.setItem(
      'anidev:player:progress:guest',
      JSON.stringify(localAnime(1, 400, Date.now() + 1000))
    )
    document.body.innerHTML = SECTION_HTML
    await hydrateContinue(server())
    expect(titles('all')).toContain('anime 1')
  })

  it('tells the account and hides the section once empty', async () => {
    shell.value = { user: { id: 'u' } }
    const fetchImpl = server([anime(1, { title: 'Only' })])
    await hydrateContinue(fetchImpl)
    remove('Only')
    await vi.waitFor(() => expect(root().hidden).toBe(true))
    await vi.waitFor(() =>
      expect(fetchImpl).toHaveBeenCalledWith(
        '/api/user/continue?kind=anime&id=1',
        expect.objectContaining({ method: 'DELETE' })
      )
    )
  })

  it('applies the account removals to the entries of this device', async () => {
    writeLocal('u')
    shell.value = { user: { id: 'u' } }
    const fetchImpl = vi.fn((url: string) =>
      url === '/api/user/continue'
        ? json({
            data: [],
            meta: {
              dismissed: [
                { kind: 'anime', id: 1, at: new Date(NOW + 1).toISOString() },
              ],
            },
          })
        : server()(url)
    )
    await hydrateContinue(fetchImpl)
    expect(titles('all')).toEqual(['manga 7'])
  })
})
