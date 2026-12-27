import { beforeEach, describe, expect, it, vi } from 'vitest'

await vi.hoisted(() => import('@/test-utils/compute-only-cache-env'))

const m = vi.hoisted(() => ({
  character: vi.fn(),
  staff: vi.fn(),
  characterProfile: vi.fn(),
  personProfile: vi.fn(),
}))
vi.mock('@media/repositories/character-media', () => ({
  characterMediaRepository: { getMediaByCharacterId: m.character },
}))
vi.mock('@media/repositories/staff-media', () => ({
  staffMediaRepository: { getMediaByStaffId: m.staff },
}))
vi.mock('@people/services/character', () => ({
  characterService: { getProfile: m.characterProfile },
}))
vi.mock('@people/services/person', () => ({
  personService: { getProfile: m.personProfile },
}))

const { peopleMediaService } = await import('@people/services/people-media')

const row = (id: number, src: string) => ({
  id,
  mediaType: 'poster',
  src,
  size: null,
})

beforeEach(() => vi.clearAllMocks())

describe('peopleMediaService', () => {
  it('maps the character rows into gallery items once per picture', async () => {
    m.character.mockResolvedValue([
      row(1, 'https://s4.anilist.co/a.png'),
      row(2, 'https://s4.anilist.co/a.png'),
    ])
    const { value } = await peopleMediaService.getGallery('character', 40)
    expect(m.character).toHaveBeenCalledWith(40)
    // URLs come from the shared fake of `@media/mappers/media-url`.
    expect(value).toEqual([
      expect.objectContaining({
        id: 1,
        url: 'https://cdn.test/character/40',
      }),
    ])
  })

  it('reads staff_media for a person', async () => {
    m.staff.mockResolvedValue([row(1, 'https://s4.anilist.co/a.png')])
    const { value } = await peopleMediaService.getGallery('staff', 81)
    expect(m.staff).toHaveBeenCalledWith(81)
    expect(value[0]?.url).toBe('https://cdn.test/staff/81')
  })

  it('keeps the profile rule: a hidden character has no media', async () => {
    m.characterProfile.mockRejectedValue(new Error('not found'))
    await expect(peopleMediaService.getGallery('character', 1)).rejects.toThrow(
      'not found'
    )
    expect(m.character).not.toHaveBeenCalled()
  })
})
