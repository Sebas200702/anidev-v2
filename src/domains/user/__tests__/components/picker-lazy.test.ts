// @vitest-environment happy-dom
import { createPicker } from '@user/components/onboarding-profile/picker'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const groups = [
  {
    animeId: 5,
    title: 'Frieren',
    characters: [
      { id: 40, name: 'Frieren', role: 'Main', imageUrl: '/c40.webp' },
    ],
    banners: [],
  },
]
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const stubOk = () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: groups }),
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const setup = (lazy = true) => {
  document.body.innerHTML = `
    <div data-image-picker="avatar" hidden>
      <h2 data-picker-title tabindex="-1"></h2><img data-picker-current />
      <b data-picker-name></b><b data-picker-from></b><b data-picker-error></b>
      <div data-picker-list ${lazy ? 'data-picker-lazy="avatar"' : ''}>
        <section hidden data-picker-upload></section>
      </div>
      <input type="file" data-picker-file />
      <button type="button" data-picker-cancel></button>
      <button type="button" data-picker-save></button>
    </div>`
  const dialog = document.querySelector('[data-image-picker]') as HTMLElement
  const onSave = vi.fn()
  const picker = createPicker({
    dialog,
    signal: new AbortController().signal,
    onSave,
    onClose: vi.fn(),
  })
  return { dialog, picker, onSave }
}
const option = () =>
  document.querySelector<HTMLElement>('[data-picker-option="character:40"]')

beforeEach(() => stubOk())
afterEach(() => vi.unstubAllGlobals())

it('does not fetch until the picker opens', () => {
  setup()
  expect(fetch).not.toHaveBeenCalled()
})

it('fetches once on open, renders options and selects the current image', async () => {
  const { picker } = setup()
  picker.open({ src: '/c40.webp' })
  picker.open({ src: '/c40.webp' })
  await flush()

  expect(fetch).toHaveBeenCalledTimes(1)
  expect(option()?.getAttribute('aria-pressed')).toBe('true')
  expect(
    document.querySelector('[data-picker-list]')?.hasAttribute('aria-busy')
  ).toBe(false)
})

it('saves a pick from lazily rendered options', async () => {
  const { picker, onSave } = setup()
  picker.open({ src: '/other.webp' })
  await flush()
  option()?.click()
  document.querySelector<HTMLElement>('[data-picker-save]')?.click()

  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({ key: 'character:40', src: '/c40.webp' })
  )
})

it('shows an error and retries on the next open when the fetch fails', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
  const { picker } = setup()
  picker.open({ src: '/x.webp' })
  await flush()
  expect(document.querySelector('[data-picker-error]')?.textContent).toContain(
    'gallery'
  )

  const retry = stubOk()
  picker.open({ src: '/x.webp' })
  await flush()
  expect(retry).toHaveBeenCalledTimes(1)
  expect(option()).not.toBeNull()
})

it('never fetches when the options were rendered by the server', async () => {
  const { picker } = setup(false)
  picker.open({ src: '/x.webp' })
  await flush()
  expect(fetch).not.toHaveBeenCalled()
})
