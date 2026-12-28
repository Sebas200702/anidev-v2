/**
 * How {@link fetchMediaAsset} treats a host that limits requests.
 *
 * @module domains/media/__tests__/services/media-fetch-originals
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { UpstreamThrottledError } from '@media/errors'
import { fetchMediaAsset } from '@media/services/media-fetch'

const fetchMock = vi.fn()
const lookupMock = vi.hoisted(() => vi.fn())
vi.mock('node:dns/promises', () => ({ lookup: lookupMock }))

const commons = (name: string) =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${name}?width=600`

const picture = () =>
  new Response(new Uint8Array(3), {
    headers: { 'content-type': 'image/jpeg' },
  })

beforeEach(() => {
  lookupMock.mockResolvedValue([{ address: '93.184.216.34', family: 4 }])
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('fetchMediaAsset against a limiting host', () => {
  it.each([429, 503])(
    'reports a %i as throttled, asking once',
    async (code) => {
      fetchMock.mockResolvedValue(new Response(null, { status: code }))

      const refused = fetchMediaAsset(commons(`Refused_${code}.jpg`))

      await expect(refused).rejects.toBeInstanceOf(UpstreamThrottledError)
      await expect(refused).rejects.toMatchObject({ details: { status: code } })
      expect(fetchMock).toHaveBeenCalledTimes(1)
    }
  )

  it('asks once for an original wanted several times at once', async () => {
    fetchMock.mockImplementation(async () => picture())
    const url = commons('Shared.jpg')

    const assets = await Promise.all([
      fetchMediaAsset(url),
      fetchMediaAsset(url),
      fetchMediaAsset(url),
    ])

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(assets.map(({ buffer }) => buffer.length)).toEqual([3, 3, 3])
  })

  it('asks again after a refusal', async () => {
    const url = commons('Again.jpg')
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 429 }))
    fetchMock.mockResolvedValueOnce(picture())

    await expect(fetchMediaAsset(url)).rejects.toThrow()

    await expect(fetchMediaAsset(url)).resolves.toMatchObject({
      mimeType: 'image/jpeg',
    })
  })

  it('has two requests at most waiting on Wikimedia', async () => {
    const answers: (() => void)[] = []
    fetchMock.mockImplementation(
      () => new Promise((done) => answers.push(() => done(picture())))
    )

    const all = ['A', 'B', 'C'].map((name) =>
      fetchMediaAsset(commons(`${name}.jpg`))
    )
    await vi.waitFor(() => expect(answers).toHaveLength(2))
    await new Promise((done) => setTimeout(done, 20))
    expect(fetchMock).toHaveBeenCalledTimes(2)

    answers[0]()
    await vi.waitFor(() => expect(answers).toHaveLength(3))
    answers[1]()
    answers[2]()
    await Promise.all(all)
  })
})
