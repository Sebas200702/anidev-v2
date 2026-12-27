import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorCodes } from '@shared/errors/codes'
import { InfraError } from '@shared/errors/app-error'

const m = vi.hoisted(() => ({ getCharacter: vi.fn(), getPerson: vi.fn() }))
vi.mock('@people/services', () => ({
  characterService: { getProfile: m.getCharacter },
  personService: { getProfile: m.getPerson },
}))

import {
  resolveCharacterPage,
  resolvePersonPage,
} from '@people/utils/resolve-people-page'

const guts = { malId: 422, name: 'Guts' }

beforeEach(() => {
  vi.clearAllMocks()
  m.getCharacter.mockResolvedValue({ value: guts })
  m.getPerson.mockResolvedValue({
    value: { malId: 65, name: 'Miyano, Mamoru' },
  })
})

describe('resolveCharacterPage', () => {
  it('renders the canonical URL and defaults to overview', async () => {
    expect(await resolveCharacterPage({ malId: '422', slug: 'guts' })).toEqual({
      kind: 'ok',
      profile: guts,
      tab: 'overview',
    })
  })

  it('redirects a stale slug keeping the tab', async () => {
    expect(
      await resolveCharacterPage({ malId: '422', slug: 'old', tab: 'voices' })
    ).toEqual({ kind: 'redirect', location: '/character/422/guts/voices' })
  })

  it('redirects a missing slug and an explicit overview', async () => {
    expect(await resolveCharacterPage({ malId: '422' })).toEqual({
      kind: 'redirect',
      location: '/character/422/guts',
    })
    expect(
      await resolveCharacterPage({
        malId: '422',
        slug: 'guts',
        tab: 'overview',
      })
    ).toEqual({ kind: 'redirect', location: '/character/422/guts' })
  })

  it('404s a bad id, an unknown tab and a missing character', async () => {
    expect(await resolveCharacterPage({ malId: 'x', slug: 'a' })).toEqual({
      kind: 'not-found',
    })
    expect(
      await resolveCharacterPage({ malId: '422', slug: 'guts', tab: 'credits' })
    ).toEqual({ kind: 'not-found' })
    m.getCharacter.mockRejectedValue(new Error('CHARACTER_NOT_FOUND'))
    expect(await resolveCharacterPage({ malId: '1', slug: 'a' })).toEqual({
      kind: 'not-found',
    })
  })

  it('degrades when the database fails', async () => {
    m.getCharacter.mockRejectedValue(
      new InfraError(ErrorCodes.DB_ERROR, 'db down')
    )
    expect(await resolveCharacterPage({ malId: '422', slug: 'guts' })).toEqual({
      kind: 'degraded',
    })
  })
})

describe('resolvePersonPage', () => {
  it('serves the person tabs under /staff', async () => {
    expect(
      await resolvePersonPage({
        malId: '65',
        slug: 'mamoru-miyano',
        tab: 'roles',
      })
    ).toMatchObject({ kind: 'ok', tab: 'roles' })
    expect(await resolvePersonPage({ malId: '65', slug: 'x' })).toEqual({
      kind: 'redirect',
      location: '/staff/65/mamoru-miyano',
    })
  })
})

describe('media tab route', () => {
  it('resolves on both pages; an unknown tab stays a 404', async () => {
    for (const resolve of [resolveCharacterPage, resolvePersonPage]) {
      const hit = await resolve({ malId: '422', slug: 'x', tab: 'media' })
      expect(hit).toMatchObject({
        kind: 'redirect',
        location: expect.stringMatching(/\/media$/),
      })
      expect(
        await resolve({ malId: '422', slug: 'x', tab: 'gallery' })
      ).toEqual({ kind: 'not-found' })
    }
  })
})
