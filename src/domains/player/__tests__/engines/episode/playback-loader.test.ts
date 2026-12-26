import { pollPlayback } from '@player/engines/episode/playback'
import { describe, expect, it, vi } from 'vitest'
import { hlsSource, playbackData } from '@player/__tests__/helpers/episode'

const envelope = (pending: boolean, sources = [hlsSource]) => ({
  data: {
    pending,
    playback: {
      ...playbackData(sources).sources,
      subtitles: [],
      languages: playbackData(sources).languages,
    },
  },
})

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status })

const run = (responses: Array<() => Response | Promise<Response>>) => {
  const fetchImpl = vi.fn(async () => {
    const next = responses.shift()
    if (!next) throw new Error('no more answers')
    return next()
  })
  const onData = vi.fn()
  const sleep = vi.fn(async () => {})
  const done = pollPlayback({
    url: '/p',
    signal: new AbortController().signal,
    onData,
    fetchImpl: fetchImpl as unknown as typeof fetch,
    delays: [10, 20, 30],
    sleep,
  })
  return { fetchImpl, onData, sleep, done }
}

describe('pollPlayback', () => {
  it('stops after the first answer when nothing is pending', async () => {
    const { fetchImpl, onData, done } = run([() => reply(envelope(false))])
    await done
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(onData).toHaveBeenCalledTimes(1)
  })

  it('polls while pending and keeps the sources it already holds', async () => {
    const { onData, sleep, done } = run([
      () => reply(envelope(true)),
      () => reply(envelope(false, [{ ...hlsSource, url: '/resigned' }])),
    ])
    await done
    expect(sleep).toHaveBeenCalledWith(10)
    const last = onData.mock.calls.at(-1)?.[0]
    expect(last.sources.sub[0].url).toBe(hlsSource.url)
  })

  it('skips failing and malformed answers to the next delay', async () => {
    const { onData, fetchImpl, done } = run([
      () => reply({}, 500),
      () => reply({ nope: true }),
      () => {
        throw new Error('offline')
      },
      () => reply(envelope(true)),
    ])
    await done
    expect(fetchImpl).toHaveBeenCalledTimes(4)
    expect(onData).toHaveBeenCalledTimes(1)
  })
})

describe('pollPlayback of an unreleased episode', () => {
  const refusal = () => reply({ code: 'EPISODE_NOT_AIRED' }, 403)

  it('stops at once and says so', async () => {
    const { fetchImpl, onData, sleep, done } = run([refusal])
    await expect(done).resolves.toBe('not-aired')
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    expect(sleep).not.toHaveBeenCalled()
    expect(onData).not.toHaveBeenCalled()
  })

  it('keeps polling after any other 403', async () => {
    const { fetchImpl, done } = run([
      () => reply({ code: 'FORBIDDEN' }, 403),
      () => reply(envelope(false)),
    ])
    await expect(done).resolves.toBeUndefined()
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })
})
