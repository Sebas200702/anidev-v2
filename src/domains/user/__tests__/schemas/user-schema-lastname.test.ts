/**
 * Regression tests for one-word Google names and profile write hardening.
 *
 * @module domains/user/__tests__/schemas/user-schema-lastname
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { APP_BASE_URL: 'https://anidev.app', S3_PUBLIC_URL: undefined },
}))

import { userProfileSchema } from '@user/schemas/user-schema'
import {
  profileIdentitySchema,
  updateUserProfileSchema,
} from '@user/schemas/user-profile-write-schema'

describe('userProfileSchema lastName', () => {
  it('accepts an empty lastName (single-word Google name)', () => {
    const result = userProfileSchema.safeParse({
      id: 'u1',
      name: 'Madonna',
      lastName: '',
    })
    expect(result.success).toBe(true)
  })

  it('still rejects an empty name', () => {
    expect(
      userProfileSchema.safeParse({ id: 'u1', name: '', lastName: '' }).success
    ).toBe(false)
  })
})

describe('profileIdentitySchema', () => {
  const base = { name: 'Ada', lastName: 'Lovelace', gender: 'female' }

  it('accepts an empty lastName so the client can resend its profile', () => {
    expect(
      profileIdentitySchema.safeParse({ ...base, lastName: '' }).success
    ).toBe(true)
  })

  it('rejects a whitespace-only name', () => {
    expect(
      profileIdentitySchema.safeParse({ ...base, name: '   ' }).success
    ).toBe(false)
  })

  it('trims name and lastName', () => {
    const parsed = profileIdentitySchema.parse({
      ...base,
      name: ' Ada ',
      lastName: ' Lovelace ',
    })
    expect(parsed).toMatchObject({ name: 'Ada', lastName: 'Lovelace' })
  })

  it('resolves a relative /media avatar to an absolute allowed URL', () => {
    const parsed = profileIdentitySchema.parse({
      ...base,
      avatar: '/media/character/417/poster/large',
    })
    expect(parsed.avatar).toBe(
      'https://anidev.app/media/character/417/poster/large'
    )
  })

  it.each(['/api/user/u1', '//evil.example/media/x', '/media/../api/x'])(
    'rejects relative avatar %s outside /media',
    (avatar) => {
      expect(profileIdentitySchema.safeParse({ ...base, avatar }).success).toBe(
        false
      )
    }
  )

  it.each(['2000-01-31', '1906-12-09'])('accepts birthday %s', (birthday) => {
    expect(profileIdentitySchema.safeParse({ ...base, birthday }).success).toBe(
      true
    )
  })

  it.each(['not-a-date', '2000-13-45', '31/01/2000'])(
    'rejects birthday %s',
    (birthday) => {
      expect(
        profileIdentitySchema.safeParse({ ...base, birthday }).success
      ).toBe(false)
    }
  )
})

describe('updateUserProfileSchema', () => {
  it('accepts a patch that resends an empty lastName', () => {
    expect(
      updateUserProfileSchema.safeParse({
        params: { userId: 'u1' },
        body: { lastName: '' },
      }).success
    ).toBe(true)
  })
})
