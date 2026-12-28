// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { initMangaShelf } from '@manga/components/manga-cta/shelf'

const spine = (id: number, title: string) => `
  <li data-shelf-item="${title}">
    <label><input type="radio" name="shelf" id="s${id}" /></label>
    <div><button type="reset">Put it back</button></div>
  </li>`
const status = () => document.querySelector('[role=status]')?.textContent
const pull = (id: number) =>
  (document.getElementById(`s${id}`) as HTMLInputElement).click()
const putBack = () => document.querySelector('button')?.click()

beforeEach(() => {
  document.body.innerHTML = `<form data-manga-shelf><p role="status"></p><ul data-shelf-row>${spine(1, 'Berserk')}${spine(2, 'Monster')}</ul></form>`
  HTMLElement.prototype.scrollIntoView = vi.fn()
  const row = document.querySelector('ul') as HTMLElement
  Object.defineProperty(row, 'scrollWidth', { value: 1500 })
  Object.defineProperty(row, 'clientWidth', { value: 400 })
  initMangaShelf()
  initMangaShelf()
})

describe('initMangaShelf', () => {
  it('starts in the middle so the spines run off both edges', () => {
    expect(document.querySelector('ul')?.scrollLeft).toBe(550)
  })

  it('announces a pulled volume', () => {
    pull(2)

    expect(status()).toBe('Monster is out. Pull another, or put it back.')
  })

  it('brings the pulled volume into view', () => {
    pull(1)

    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalledWith({
      block: 'nearest',
      inline: 'nearest',
    })
  })

  it('announces the volume put back and keeps the focus on its spine', () => {
    pull(1)

    putBack()

    expect(status()).toBe('Berserk is back on the shelf.')
    expect(document.activeElement?.id).toBe('s1')
  })
})
