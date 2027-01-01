// @vitest-environment happy-dom
/**
 * A list that grows with its next pages.
 *
 * @module shared/__tests__/components/list-feed
 */
import { mountListFeed } from '@components/list-feed/controller'
import { entryKey, saveScroll } from '@utils/scroll-restore'
import { beforeEach, expect, it, vi } from 'vitest'

const page = (items: string, next: string) => `
  <ul data-feed-list="works">${items}</ul>
  <list-feed data-feed="works">
    <nav data-feed-pages>${next ? `<a rel="next" href="${next}">Next</a>` : ''}</nav>
    <div data-feed-controls hidden>
      <button type="button" data-feed-more data-retry="Try again">Show more</button>
      <p data-feed-error hidden>Could not load.</p>
      <div data-feed-skeleton hidden></div>
    </div>
  </list-feed>`

const get = <T extends Element>(selector: string) =>
  document.querySelector(selector) as T
const host = () => get<HTMLElement>('list-feed')
const texts = () =>
  [...document.querySelectorAll('[data-feed-list] li')].map((li) =>
    li.textContent?.trim()
  )
const answer = (html: string, ok = true) =>
  vi.fn(async () => new Response(html, { status: ok ? 200 : 500 }))
const press = async () => {
  get<HTMLButtonElement>('[data-feed-more]').click()
  await new Promise((done) => setTimeout(done, 0))
}

beforeEach(() => {
  sessionStorage.clear()
  document.documentElement.removeAttribute('data-list-loading')
  document.body.innerHTML = page('<li>a</li>', '/works?page=2')
})

it('leaves the page links when no loading mode is chosen', () => {
  mountListFeed(host())
  expect(get<HTMLElement>('[data-feed-pages]').hidden).toBe(false)
  expect(get<HTMLElement>('[data-feed-controls]').hidden).toBe(true)
})

it('appends the next page on "Show more" until there is no next', async () => {
  document.documentElement.dataset.listLoading = 'more'
  const request = answer(page('<li>b</li>', ''))
  mountListFeed(host(), { request })
  expect(get<HTMLElement>('[data-feed-pages]').hidden).toBe(true)
  await press()
  expect(request).toHaveBeenCalledWith('/works?page=2')
  expect(texts()).toEqual(['a', 'b'])
  expect(get<HTMLElement>('[data-feed-controls]').hidden).toBe(true)
})

it('joins a group split between two pages', async () => {
  const group = (item: string) =>
    `<li data-feed-group="v1"><ol data-feed-items><li>${item}</li></ol></li>`
  document.body.innerHTML = page(group('a'), '/works?page=2')
  document.documentElement.dataset.listLoading = 'more'
  mountListFeed(host(), { request: answer(page(group('b'), '')) })
  await press()
  expect(document.querySelectorAll('[data-feed-group]')).toHaveLength(1)
  expect(document.querySelectorAll('[data-feed-items] li')).toHaveLength(2)
})

it('shows the error, a retry and the page links when a page fails', async () => {
  document.documentElement.dataset.listLoading = 'more'
  mountListFeed(host(), { request: answer('', false) })
  await press()
  expect(texts()).toEqual(['a'])
  expect(get<HTMLElement>('[data-feed-error]').hidden).toBe(false)
  expect(get<HTMLElement>('[data-feed-pages]').hidden).toBe(false)
  expect(get('[data-feed-more]').textContent).toBe('Try again')
})

it('follows a preference that arrives later', () => {
  mountListFeed(host())
  document.documentElement.dataset.listLoading = 'more'
  document.dispatchEvent(new CustomEvent('settings:applied'))
  expect(get<HTMLElement>('[data-feed-controls]').hidden).toBe(false)
})

it('loads again the parts shown before when the page comes back', async () => {
  document.documentElement.dataset.listLoading = 'more'
  const request = answer(page('<li>b</li>', ''))
  const dispose = mountListFeed(host(), { request })
  await press()
  dispose()
  document.body.innerHTML = page('<li>a</li>', '/works?page=2')
  mountListFeed(host(), { request })
  await new Promise((done) => setTimeout(done, 0))
  expect(texts()).toEqual(['a', 'b'])
})

it('loads them when the preference is marked after the pager mounts', async () => {
  document.documentElement.dataset.listLoading = 'more'
  const request = answer(page('<li>b</li>', ''))
  const dispose = mountListFeed(host(), { request })
  await press()
  dispose()
  document.documentElement.removeAttribute('data-list-loading')
  document.body.innerHTML = page('<li>a</li>', '/works?page=2')
  mountListFeed(host(), { request })
  document.documentElement.dataset.listLoading = 'more'
  document.dispatchEvent(new CustomEvent('settings:applied'))
  await new Promise((done) => setTimeout(done, 0))
  expect(texts()).toEqual(['a', 'b'])
})

it('returns to where the list was left, past the first part', async () => {
  document.documentElement.dataset.listLoading = 'more'
  const request = answer(page('<li>b</li>', ''))
  const dispose = mountListFeed(host(), { request })
  await press()
  dispose()
  saveScroll(sessionStorage, entryKey({ state: null, url: location }), 900)
  document.body.innerHTML = `<div id="app">${page('<li>a</li>', '/works?page=2')}</div>`
  mountListFeed(host(), { request })
  await new Promise((done) => setTimeout(done, 0))
  expect(get<HTMLElement>('#app').scrollTop).toBe(900)
})
