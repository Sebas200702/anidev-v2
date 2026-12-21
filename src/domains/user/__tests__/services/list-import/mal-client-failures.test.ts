import { describe, expect, it } from 'vitest'
import { fetchMalList } from '@user/services/list-import/mal-client'
import { InfraError } from '@shared/errors/infra-error'
import { BASE, item, page } from '@user/__tests__/helpers/mal-fixtures'
import { installFetchMock } from '@user/__tests__/helpers/fetch-mock'

const fetchMock = installFetchMock()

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
