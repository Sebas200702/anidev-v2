import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchMalList } from '@user/services/list-import/mal-client'
import { InfraError } from '@shared/errors/infra-error'

const fetchMock = vi.fn()
const BASE = 'https://api.myanimelist.net/v2'

const item = (id: number, overrides: Record<string, unknown> = {}) => ({
  node: { id },
  list_status: {
    status: 'watching',
    score: 7,
    num_episodes_watched: 3,
    updated_at: '2026-01-02T03:04:05+00:00',
    ...overrides,
  },
})

const page = (data: unknown[], next?: string) =>
  new Response(JSON.stringify({ data, paging: next ? { next } : {} }), {
    status: 200,
  })

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchMalList failures', () => {
  it('maps a 429 to an EXTERNAL_API_ERROR infra error', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 429 }))
    const error = await fetchMalList('u', 'c', 10).catch((e) => e)
    expect(error).toBeInstanceOf(InfraError)
    expect(error.code).toBe('EXTERNAL_API_ERROR')
  })

  it('maps a network rejection (including a refused redirect) to an infra error', async () => {
    fetchMock.mockRejectedValue(new TypeError('redirect mode is set to error'))
    await expect(fetchMalList('u', 'c', 10)).rejects.toBeInstanceOf(InfraError)
  })

  it('maps an unknown list status to an infra error', async () => {
    fetchMock.mockResolvedValue(page([item(1, { status: 'bogus' })]))
    await expect(fetchMalList('u', 'c', 10)).rejects.toBeInstanceOf(InfraError)
  })

  it('maps an unparseable updated_at to an infra error', async () => {
    fetchMock.mockResolvedValue(page([item(1, { updated_at: 'not a date' })]))
    const error = await fetchMalList('u', 'c', 10).catch((e) => e)
    expect(error).toBeInstanceOf(InfraError)
    expect(error.code).toBe('EXTERNAL_API_ERROR')
  })

  it('flags truncation when exactly the limit was read and a next page remains', async () => {
    fetchMock.mockResolvedValue(
      page([item(1), item(2)], `${BASE}/users/u/animelist?offset=2`)
    )
    const { entries, truncated } = await fetchMalList('u', 'c', 2)
    expect(entries).toHaveLength(2)
    expect(truncated).toBe(true)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
