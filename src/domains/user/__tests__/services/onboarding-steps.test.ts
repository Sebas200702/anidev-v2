import { beforeEach, describe, expect, it, vi } from 'vitest'

const getUserProfileById = vi.hoisted(() => vi.fn())
const getGallery = vi.hoisted(() => vi.fn())
const getFavorites = vi.hoisted(() => vi.fn())
const getSuggestions = vi.hoisted(() => vi.fn())

vi.mock('@user/repositories/user', () => ({
  userRepository: { getUserProfileById },
}))
vi.mock('@user/repositories/favorites', () => ({
  favoritesRepository: {
    getGenreNames: async (ids: number[]) =>
      new Map(ids.map((id) => [id, `Genre ${id}`])),
  },
}))
vi.mock('@user/services/favorites', () => ({
  favoritesService: { getFavorites, getSuggestions },
}))
vi.mock('@user/services/profile-gallery', () => ({
  profileGalleryService: { getGallery },
}))
vi.mock('@media/services/get-anime-media', () => ({
  getAnimeMediaByIds: async () => ({}),
}))
vi.mock('@lib/storage', () => ({ isStorageEnabled: () => false }))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))

const {
  loadFavoritesStep,
  loadHabitsStep,
  loadProfileStep,
  loadTasteStep,
  loadThemeStep,
} = await import('@user/services/onboarding')

const item = (key: string) => ({
  key,
  title: key,
  artist: '',
  meta: '',
  imageUrl: '',
  score: '',
})
const row = {
  id: 'p1',
  userId: 'u1',
  name: 'Hana',
  lastName: 'Mori',
  birthday: '2001-02-03',
  gender: 'female',
  avatar: '/a.webp',
  banner: '/b.webp',
  favoriteGenres: '1',
  interests: 'manga',
  createdAt: new Date(0),
  updatedAt: new Date(0),
}
type User = Parameters<typeof loadProfileStep>[0]
const user = { id: 'u1', name: 'hana', createdAt: new Date(0) } as User

beforeEach(() => {
  vi.clearAllMocks()
  getUserProfileById.mockResolvedValue(row)
  getGallery.mockResolvedValue([])
  getFavorites.mockResolvedValue({
    anime: [item('anime:1'), item('anime:2')],
    manga: [],
    music: [],
  })
  getSuggestions.mockResolvedValue({
    anime: [
      { title: 'Most popular', items: [item('anime:2'), item('anime:3')] },
    ],
    manga: [],
    music: [{ title: 'Openings', items: [item('music:9')] }],
  })
})

describe('steps after the profile', () => {
  it('need a profile first', async () => {
    getUserProfileById.mockResolvedValue(undefined)
    const steps = [
      loadTasteStep,
      loadFavoritesStep,
      loadHabitsStep,
      loadThemeStep,
    ]
    for (const load of steps) expect(await load('u1')).toBeUndefined()
  })

  it('load what was answered before', async () => {
    const taste = await loadTasteStep('u1')
    expect(taste).toMatchObject({ interests: ['manga'], likedGenres: [1] })
    expect(taste?.genres.length).toBeGreaterThan(0)

    expect((await loadFavoritesStep('u1'))?.picked).toHaveLength(2)
    expect(getSuggestions).toHaveBeenCalledWith(['Genre 1'])

    const habits = await loadHabitsStep('u1')
    expect(habits?.profile).toMatchObject({
      name: 'Hana Mori',
      genres: ['Genre 1'],
    })
  })

  it('draw the preview with favourites first, then suggestions', async () => {
    const theme = await loadThemeStep('u1')
    expect(theme?.appearance.themeId).toBe('anidev')
    expect(theme?.preview.posters.map(({ key }) => key)).toEqual([
      'anime:1',
      'anime:2',
      'anime:3',
    ])
    expect(theme?.preview.song?.key).toBe('music:9')
  })
})

describe('loadProfileStep', () => {
  it('starts from the saved profile', async () => {
    const step = await loadProfileStep(user)
    expect(step).toMatchObject({
      hasProfile: true,
      identity: { name: 'Hana Mori', birthday: '2001-02-03' },
      images: { avatar: { src: '/a.webp' }, banner: { src: '/b.webp' } },
      joined: 'January 1970',
    })
  })

  it('works without a profile or a gallery', async () => {
    getUserProfileById.mockResolvedValue(undefined)
    getGallery.mockRejectedValue(new Error('down'))
    const step = await loadProfileStep(user)
    expect(step).toMatchObject({
      hasProfile: false,
      identity: { name: 'hana', birthday: '', gender: '' },
      gallery: [],
    })
  })
})
