import { beforeEach, describe, expect, it, vi } from 'vitest'
import { studioNames } from '@news/services/studio-names'

const page = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@producer/services/producer-studio', () => ({
  producerStudioService: { getStudioPage: page },
}))

const studio = (malId: number, name: string) => ({
  malId,
  name,
  role: 'studio',
})
const shared = [studio(2, 'Young Animal'), studio(2, 'Kyoto Animation')]

beforeEach(() => {
  page.mockReset().mockResolvedValue({ value: { name: 'Kyoto Animation' } })
})

describe('studioNames', () => {
  it('keeps the company name of an id a magazine shares', async () => {
    const licensor = { malId: 9, name: 'Funimation', role: 'licensor' }
    expect(await studioNames([...shared, licensor])).toEqual([
      'Kyoto Animation',
    ])
    expect(page).toHaveBeenCalledWith(2)
  })

  it('asks nothing for an id with one name', async () => {
    expect(await studioNames([studio(4, 'Bones')])).toEqual(['Bones'])
    expect(page).not.toHaveBeenCalled()
  })

  it('gives no name it cannot tell apart', async () => {
    page.mockRejectedValue(new Error('down'))
    expect(await studioNames(shared)).toEqual([])
  })
})
