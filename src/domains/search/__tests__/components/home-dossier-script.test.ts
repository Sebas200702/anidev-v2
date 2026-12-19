// @vitest-environment happy-dom
/**
 * Tests for the lazy panels of the home trending dossier.
 *
 * @module domains/search/__tests__/components/home-dossier-script
 */
import { initHomeDossier } from '@search/components/home-dossier/script'
import { createPanelLoader } from '@search/components/home-dossier/panel-loader'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const fetchMock = vi.fn()
const okResponse = (html: string) => ({ ok: true, text: async () => html })
const pick = <T extends Element>(selector: string) =>
  document.querySelector(selector) as T
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

const mount = () => {
  document.body.innerHTML = `
    <article data-dossier>
      <input type="radio" name="t" data-dossier-radio="0" checked />
      <input type="radio" name="t" data-dossier-radio="1" />
      <div>
        <div data-dossier-panel="0"><p>first</p></div>
        <div data-dossier-panel="1" data-dossier-src="/partials/home/dossier/manga"></div>
      </div>
      <label data-dossier-tab="1">Manga</label>
    </article>`
  return {
    radio: pick<HTMLInputElement>('[data-dossier-radio="1"]'),
    panel: pick<HTMLElement>('[data-dossier-panel="1"]'),
    first: pick<HTMLInputElement>('[data-dossier-radio="0"]'),
  }
}

const choose = (radio: HTMLInputElement) => {
  radio.checked = true
  radio.dispatchEvent(new Event('change', { bubbles: true }))
}

describe('createPanelLoader', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('fetches a panel once and serves repeats from memory', async () => {
    fetchMock.mockResolvedValue(okResponse('<p>x</p>'))
    const load = createPanelLoader()

    expect(await Promise.all([load('/a'), load('/a')])).toEqual([
      '<p>x</p>',
      '<p>x</p>',
    ])
    expect(await load('/a')).toBe('<p>x</p>')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('resolves undefined on a bad status or network error and retries later', async () => {
    const load = createPanelLoader()
    fetchMock.mockResolvedValueOnce({ ok: false })
    expect(await load('/a')).toBeUndefined()
    fetchMock.mockRejectedValueOnce(new Error('offline'))
    expect(await load('/a')).toBeUndefined()
    fetchMock.mockResolvedValueOnce(okResponse('<p>ok</p>'))
    expect(await load('/a')).toBe('<p>ok</p>')
  })
})

describe('initHomeDossier', () => {
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => vi.unstubAllGlobals())

  it('keeps the server-rendered first panel and fetches nothing at start', () => {
    const { first } = mount()
    const dispose = initHomeDossier()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(first.checked).toBe(true)
    dispose()
  })

  it('loads a panel the first time its tab is chosen, never again', async () => {
    fetchMock.mockResolvedValue(okResponse('<h3>Manga #1</h3>'))
    const { radio, panel, first } = mount()
    const dispose = initHomeDossier()

    choose(radio)
    expect(panel.getAttribute('aria-busy')).toBe('true')
    await flush()
    expect(panel.innerHTML).toBe('<h3>Manga #1</h3>')
    expect(panel.dataset.state).toBe('ready')
    expect(panel.hasAttribute('aria-busy')).toBe(false)

    choose(first)
    choose(radio)
    await flush()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith('/partials/home/dossier/manga', {
      headers: { accept: 'text/html' },
    })
    dispose()
  })

  it('prefetches on hover so the click reuses the request', async () => {
    fetchMock.mockResolvedValue(okResponse('<p>m</p>'))
    const { radio, panel } = mount()
    const dispose = initHomeDossier()

    pick('[data-dossier-tab="1"]').dispatchEvent(
      new Event('pointerover', { bubbles: true })
    )
    choose(radio)
    await flush()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(panel.innerHTML).toBe('<p>m</p>')
    dispose()
  })

  it('shows a retry button on failure and recovers on retry', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false })
    const { radio, panel } = mount()
    const dispose = initHomeDossier()

    choose(radio)
    await flush()
    expect(panel.dataset.state).toBe('error')
    const retry = pick<HTMLButtonElement>('[data-dossier-retry]')
    expect(panel.querySelector('[role="alert"]')).not.toBeNull()

    fetchMock.mockResolvedValueOnce(okResponse('<p>back</p>'))
    retry.click()
    await flush()
    expect(panel.innerHTML).toBe('<p>back</p>')
    expect(panel.dataset.state).toBe('ready')
    dispose()
  })

  it('loads the panel of a radio restored as checked', async () => {
    fetchMock.mockResolvedValue(okResponse('<p>restored</p>'))
    const { radio, panel } = mount()
    radio.checked = true
    const dispose = initHomeDossier()
    await flush()

    expect(panel.innerHTML).toBe('<p>restored</p>')
    dispose()
  })

  it('does nothing on a page without the dossier', () => {
    document.body.innerHTML = '<main></main>'
    expect(() => initHomeDossier()()).not.toThrow()
  })
})
