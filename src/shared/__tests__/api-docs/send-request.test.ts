import { afterEach, describe, expect, it, vi } from 'vitest'
import { sendRequest } from '../../components/api-docs/try-it/send-request'

const stubFetch = (response: Response | Error) =>
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      if (response instanceof Error) throw response
      return response
    })
  )

const clock = () => {
  let t = 0
  return () => {
    t += 42
    return t
  }
}

const send = () => sendRequest('/api/x', new AbortController().signal, clock())

afterEach(() => vi.unstubAllGlobals())

describe('sendRequest', () => {
  it('reports status, timing, size and pretty JSON', async () => {
    stubFetch(new Response('{"a":1}', { status: 200 }))
    const result = await send()
    expect(result).toMatchObject({
      status: 200,
      ok: true,
      ms: 42,
      bytes: 7,
      body: '{\n  "a": 1\n}',
    })
    expect(result.notice).toBeUndefined()
  })

  it('keeps a non-JSON body as raw text', async () => {
    stubFetch(new Response('<html>', { status: 502 }))
    expect(await send()).toMatchObject({
      status: 502,
      ok: false,
      body: '<html>',
    })
  })

  it('explains a 429 with the Retry-After seconds', async () => {
    stubFetch(
      new Response('{}', { status: 429, headers: { 'retry-after': '12' } })
    )
    expect((await send()).notice).toBe('Rate limited. Try again in 12s.')
  })

  it('explains a 429 without the header', async () => {
    stubFetch(new Response('{}', { status: 429 }))
    expect((await send()).notice).toContain('Rate limited')
  })

  it('turns a network failure into a visible notice', async () => {
    stubFetch(new TypeError('failed'))
    const result = await send()
    expect(result).toMatchObject({ status: 0, ok: false })
    expect(result.notice).toContain('Network error')
  })

  it('rethrows an abort', async () => {
    stubFetch(new DOMException('aborted', 'AbortError'))
    await expect(send()).rejects.toThrow('aborted')
  })
})
