// @vitest-environment happy-dom
import {
  fetchGallery,
  renderGallery,
} from '@user/components/onboarding-profile/picker-gallery'
import type { GalleryGroup } from '@user/mappers/profile-gallery'
import { afterEach, expect, it, vi } from 'vitest'

const groups: GalleryGroup[] = [
  {
    animeId: 5,
    title: 'Sousou no Frieren',
    characters: [
      {
        id: 40,
        name: 'Frieren',
        role: 'Main',
        imageUrl: '/media/character/40/poster/large',
      },
    ],
    banners: [
      { animeId: 5, variant: 2, imageUrl: '/media/anime/5/background' },
    ],
  },
  { animeId: 6, title: 'No banners', characters: [], banners: [] },
]

afterEach(() => vi.unstubAllGlobals())

it('renders avatar options grouped by anime with the selection data', () => {
  const root = document.createElement('div')
  root.append(renderGallery('avatar', groups))

  const option = root.querySelector<HTMLElement>('[data-picker-option]')
  expect(option?.dataset.pickerOption).toBe('character:40')
  expect(option?.dataset.src).toBe('/media/character/40/poster/large')
  expect(option?.dataset.name).toBe('Frieren')
  expect(option?.dataset.from).toBe('Sousou no Frieren')
  expect(option?.getAttribute('aria-label')).toBe('Frieren')
  expect(option?.getAttribute('aria-pressed')).toBe('false')
  expect(option?.querySelector('img')?.getAttribute('src')).toContain('w=192')
  expect(option?.textContent).toContain('Main')
  expect(root.querySelector('h3')?.textContent).toBe('Sousou no Frieren')
})

it('renders banners with variant keys and skips groups without any', () => {
  const root = document.createElement('div')
  root.append(renderGallery('banner', groups))

  const options = root.querySelectorAll<HTMLElement>('[data-picker-option]')
  expect(options).toHaveLength(1)
  expect(options[0].dataset.pickerOption).toBe('anime:5:2')
  expect(options[0].dataset.from).toBe('Banner 2')
  expect(options[0].getAttribute('aria-label')).toBe(
    'Sousou no Frieren, Banner 2'
  )
  expect(root.querySelectorAll('section')).toHaveLength(1)
})

it('fetches the groups from the public gallery endpoint', async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: groups }),
  })
  vi.stubGlobal('fetch', fetchMock)

  expect(await fetchGallery()).toEqual(groups)
  expect(fetchMock).toHaveBeenCalledWith('/api/profile-gallery')
})

it('rejects when the endpoint fails', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
  await expect(fetchGallery()).rejects.toThrow()
})
