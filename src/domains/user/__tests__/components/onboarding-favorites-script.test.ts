// @vitest-environment happy-dom
import {
  get,
  getAlert,
  press,
  submit,
  type,
} from '@shared/__tests__/support/form-events'
import {
  formEnd,
  settle,
  stubFetch,
  stubNavigation,
} from '@shared/__tests__/support/form-page'
import { initOnboardingFavorites } from '@user/components/onboarding-favorites/script'
import { MAX_FAVORITES_PER_LIST } from '@user/constants'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const card = (key: string) => `
  <button type="button" data-favorite="${key}"><img src="/${key}.webp" />
    <b data-card-title>Title ${key}</b><i data-card-artist></i>
    <i data-card-meta></i><u data-card-score-box><i data-card-score></i></u>
  </button>`
const tab = (name: string, isOpen: boolean) => `
  <button type="button" data-favorite-tab="${name}" aria-pressed="${isOpen}"
    data-search-label="Search ${name}"><i data-tab-count></i></button>`
const slot =
  '<li data-tray-slot><img /><button type="button" data-tray-remove></button></li>'

const render = (stored: unknown[] = []) => {
  document.body.innerHTML = `
    <form data-onboarding-step data-user-id="u1" data-next="/next">
      <div data-favorites='${JSON.stringify(stored)}'>
        ${tab('anime', true)}${tab('music', false)}
        <input data-favorite-search /><button type="button" data-search-clear></button>
        <section data-search-results hidden><p data-search-status></p>
          <div data-search-list></div></section>
        <div data-favorite-shelves="anime">${card('anime:1')}${card('anime:2')}</div>
        <div data-favorite-shelves="music" hidden>${card('music:3')}</div>
        <template data-card-template="poster">${card('')}</template>
        <template data-card-template="square">${card('')}</template>
        <ul>${slot.repeat(3)}</ul><p data-tray-count></p><p data-tray-extra></p>
      </div><a data-step-skip></a>${formEnd}</form>`
  return initOnboardingFavorites()
}
const getCount = () => get('[data-tray-count]').textContent
const wait = (ms = 0) => vi.advanceTimersByTimeAsync(ms)

beforeEach(() => {
  sessionStorage.clear()
  delete document.documentElement.dataset.titleLang
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('picks, removes and saves, also after a reload', async () => {
  render()
  get('[data-favorite="anime:1"]').click()
  get('[data-favorite="anime:2"]').click()
  get('[data-favorite="music:3"]').click()
  expect(getCount()).toBe('3 picked')
  get('[data-tray-slot="anime:2"] button').click()
  render()
  expect(getCount()).toBe('2 picked')
  expect(get('[data-favorite="anime:1"]').getAttribute('aria-pressed')).toBe(
    'true'
  )

  const fetchMock = stubFetch({})
  stubNavigation()
  submit()
  await settle()
  expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
    favoriteAnimes: [1],
    favoriteMangas: [],
    favoriteMusic: [3],
  })
})

it('stops at the limit of each list', () => {
  const stored = Array.from({ length: MAX_FAVORITES_PER_LIST }, (_, index) => ({
    key: `anime:${index + 10}`,
    title: '',
    imageUrl: '',
  }))
  render(stored)
  get('[data-favorite="anime:1"]').click()
  expect(getAlert()).toContain(String(MAX_FAVORITES_PER_LIST))
})

it('searches the open catalog', async () => {
  vi.useFakeTimers()
  const song = { id: 7, title: 'Guren', artists: [], coverUrl: '/a.webp' }
  const fetchMock = stubFetch(
    { body: { data: [song] } },
    { body: { data: [] } }
  )
  render()
  get('[data-favorite-tab="music"]').click()
  expect(get('[data-favorite-shelves="music"]').hidden).toBe(false)
  type('[data-favorite-search]', 'gur')
  press('[data-favorite-search]', 'a')
  press('[data-favorite-search]', 'Enter')
  await wait()
  expect(fetchMock.mock.calls[0]?.[0]).toContain('type=music')
  expect(get('[data-search-results]').hidden).toBe(false)
  expect(document.querySelectorAll('[data-search-list] button')).toHaveLength(1)

  type('[data-favorite-search]', 'zzz')
  await wait(300)
  expect(get('[data-search-status]').textContent).toMatch(/Nothing found/)
  get('[data-search-clear]').click()
  expect(get('[data-search-results]').hidden).toBe(true)
})

it('says when search is down, and stops when disposed', async () => {
  vi.useFakeTimers()
  stubFetch({ status: 503 })
  const dispose = render()
  type('[data-favorite-search]', 'gur')
  await wait(300)
  expect(get('[data-search-status]').textContent).toMatch(/not available/)
  dispose?.()
  document.body.innerHTML = ''
  expect(initOnboardingFavorites()).toBeUndefined()
})

it('applies title language preference to dynamically rendered search results', async () => {
  vi.useFakeTimers()
  document.documentElement.dataset.titleLang = 'en'
  const anime = {
    malId: 52991,
    title: 'Sousou no Frieren',
    titleEnglish: "Frieren: Beyond Journey's End",
    titleJapanese: '葬送のフリーレン',
    imageUrl: '/frieren.webp',
    score: 9.3,
    type: 'TV',
    year: 2023,
    episodes: 28,
  }
  stubFetch({ body: { data: [anime] } })
  render()
  type('[data-favorite-search]', 'frieren')
  press('[data-favorite-search]', 'Enter')
  await wait()
  const titleEl = get('[data-search-list] [data-card-title]')
  expect(titleEl.getAttribute('data-title-en')).toBe(
    "Frieren: Beyond Journey's End"
  )
  expect(titleEl.getAttribute('data-title-ja')).toBe('葬送のフリーレン')
  expect(titleEl.textContent).toBe("Frieren: Beyond Journey's End")
})
