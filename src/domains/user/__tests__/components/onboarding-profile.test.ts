import { afterEach, describe, expect, it, vi } from 'vitest'
import { validateProfile } from '@user/components/onboarding-profile/helpers'
import { saveProfile } from '@user/components/onboarding-profile/requests'

const identity = { name: 'Hana', birthday: '2000-04-02', gender: 'female' }

describe('validateProfile', () => {
  const today = '2026-12-17'

  it('accepts a complete profile', () => {
    expect(validateProfile(identity, today)).toEqual({})
  })

  it('asks for each missing answer', () => {
    const errors = validateProfile(
      { name: ' ', birthday: '', gender: '' },
      today
    )
    expect(Object.keys(errors)).toEqual(['name', 'birthday', 'gender'])
  })

  it('rejects a birthday in the future or too far back', () => {
    for (const birthday of ['2026-12-18', '0200-04-02']) {
      expect(
        validateProfile({ ...identity, birthday }, today).birthday
      ).toBeDefined()
    }
  })
})

describe('birthday messages', () => {
  const today = '2026-12-17'
  const birthdayError = (birthday: string) =>
    validateProfile({ ...identity, birthday }, today).birthday

  it('names the reason for a future or too old date', () => {
    expect(birthdayError('2026-12-18')).toBe("Birthday can't be in the future.")
    expect(birthdayError('0200-04-02')).toBe('Enter a date after 1900.')
  })

  it('keeps the generic message for an empty one and accepts valid dates', () => {
    expect(birthdayError('')).toBe('Enter your date of birth.')
    expect(birthdayError(today)).toBeUndefined()
    expect(birthdayError('1900-01-01')).toBeUndefined()
  })
})

describe('saveProfile', () => {
  const stubFetch = (...statuses: number[]) => {
    const fetchMock = vi.fn()
    for (const status of statuses) {
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({}), { status })
      )
    }
    vi.stubGlobal('fetch', fetchMock)
    return () =>
      fetchMock.mock.calls.map(([url, init]) => `${init.method} ${url}`)
  }
  afterEach(() => vi.unstubAllGlobals())

  it('creates the profile, then sets the images', async () => {
    const calls = stubFetch(201, 200, 200)
    const picks = {
      avatar: { key: 'character:417', src: '/a' },
      banner: { key: 'anime:1:2', src: '/b' },
    }
    const error = await saveProfile({
      userId: 'u1',
      hasProfile: false,
      identity,
      picks,
    })
    expect(error).toBeUndefined()
    expect(calls()).toEqual([
      'POST /api/user',
      'PUT /api/user/u1/avatar/character',
      'PUT /api/user/u1/banner/anime',
    ])
    // Saved images are not sent again on a retry.
    expect(picks).toEqual({})
  })

  it('updates a profile that turned out to exist', async () => {
    const calls = stubFetch(409, 200)
    await saveProfile({
      userId: 'u1',
      hasProfile: false,
      identity,
      picks: {},
    })
    expect(calls()).toEqual(['POST /api/user', 'PATCH /api/user/u1'])
  })

  it('keeps an image that failed for the next try', async () => {
    stubFetch(200, 500)
    const picks = { avatar: { key: 'character:417', src: '/a' } }
    const error = await saveProfile({
      userId: 'u1',
      hasProfile: true,
      identity,
      picks,
    })
    expect(error).toMatch(/picture/)
    expect(picks.avatar).toBeDefined()
  })
})
