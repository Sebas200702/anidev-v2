import { describe, expect, it, vi } from 'vitest'
import { describeFailure } from '@scripts/release/discord/failure'
import { sendAnnouncement } from '@scripts/release/discord/sender'
import { parseWebhookUrl } from '@scripts/release/discord/webhook'
import { TOKEN, WEBHOOK } from './support/fixtures'

const message = {
  payload: { username: 'x' } as never,
  file: Buffer.from('png'),
  filename: 'banner.png',
}
const reply = (status: number, body = '') =>
  new Response(body || null, { status })
const run = (fetch: unknown, sleep = vi.fn(async () => {})) =>
  sendAnnouncement(new URL(WEBHOOK), message, {
    fetch: fetch as typeof globalThis.fetch,
    sleep,
  })
const failure = async (fetch: unknown) =>
  String(await run(fetch).catch((error: Error) => error.stack))

const BASE = 'https://discord.com/api/webhooks/42/a_b-C9'

describe('parseWebhookUrl', () => {
  it.each([
    [WEBHOOK, WEBHOOK],
    [BASE, BASE],
    [`${BASE}/`, BASE],
    [`${BASE}?thread_id=7`, `${BASE}?thread_id=7`],
    [`${BASE}/github`, BASE],
    [`${BASE}/slack/`, BASE],
    [`${BASE}/github?wait=true#x`, BASE],
    [
      'https://discordapp.com/api/webhooks/1/a',
      'https://discordapp.com/api/webhooks/1/a',
    ],
    [
      'https://discord.com/api/v10/webhooks/1/a/slack',
      'https://discord.com/api/v10/webhooks/1/a',
    ],
  ])('accepts %s', (raw, expected) => {
    expect(parseWebhookUrl(raw)?.href).toBe(expected)
  })

  it.each([
    'http://discord.com/api/webhooks/1/a',
    'https://evil.com/api/webhooks/1/a',
    'https://discord.com.evil.com/api/webhooks/1/a',
    'https://discord.com/api/channels/1',
    'https://user:pw@discord.com/api/webhooks/1/a',
    'https://discord.com:8443/api/webhooks/1/a',
    'https://discord.com/api/webhooks/',
    'https://discord.com/api/webhooks/1',
    'https://discord.com/api/webhooks/1/',
    'https://discord.com/api/webhooks//a',
    'https://discord.com/api/webhooks/abc/a',
    'https://discord.com/api/webhooks/1/a.b',
    'https://discord.com/api/webhooks/1/a/messages/2',
    'https://discord.com/api/webhooks/1/a/github/slack',
    'https://discord.com/api/webhooks/1/a//',
    'https://discord.com/api/vx/webhooks/1/a',
    'not a url',
  ])('rejects %s', (raw) => {
    expect(parseWebhookUrl(raw)).toBeNull()
  })
})

describe('sendAnnouncement', () => {
  it('posts multipart with wait and with_components', async () => {
    const fetch = vi.fn(async (_url: URL, _init: RequestInit) => reply(200))
    await run(fetch)
    const [url, init] = fetch.mock.calls[0] ?? []
    expect(url?.searchParams.get('wait')).toBe('true')
    expect(url?.searchParams.get('with_components')).toBe('true')
    const form = init?.body as FormData
    expect(JSON.parse(String(form.get('payload_json')))).toEqual({
      username: 'x',
    })
    expect((form.get('files[0]') as File).name).toBe('banner.png')
    expect(init?.redirect).toBe('error')
  })

  it('honours retry_after on 429', async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(reply(429, '{"retry_after":1.5}'))
      .mockResolvedValueOnce(reply(200))
    const sleep = vi.fn(async () => {})
    await run(fetch, sleep)
    expect(sleep).toHaveBeenCalledWith(1500)
    expect(fetch).toHaveBeenCalledTimes(2)
  })

  it.each([429, 503])(
    'gives up on %i after bounded retries',
    async (status) => {
      const fetch = vi.fn(async () => reply(status))
      expect(await failure(fetch)).toContain(String(status))
      expect(fetch).toHaveBeenCalledTimes(4)
    }
  )

  it('fails at once with status and a short body on other errors', async () => {
    const fetch = vi.fn(async () => reply(400, `bad ${'y'.repeat(900)}`))
    const text = await failure(fetch)
    expect(text).toContain('400')
    expect(text).toContain('bad')
    expect(text).not.toContain('y'.repeat(400))
    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('never leaks the webhook in errors', async () => {
    const thrown = vi.fn(async () => {
      throw new TypeError(`fetch failed for ${WEBHOOK}`)
    })
    expect(await failure(thrown)).not.toContain(TOKEN)
    const echoed = vi.fn(async () => reply(404, `no ${WEBHOOK} ${TOKEN}`))
    expect(await failure(echoed)).not.toContain(TOKEN)
  })

  it.each([
    WEBHOOK,
    `${WEBHOOK}/`,
    `${WEBHOOK}/github`,
    `https://discord.com/api/v10/webhooks/987654321/${TOKEN}`,
  ])('redacts id and token echoed back for %s', async (raw) => {
    const url = parseWebhookUrl(raw) as URL
    const [id = '', token = ''] = url.pathname.split('/').slice(-2)
    const body = `id=${id} token=${token}`
    const text = await describeFailure(url, reply(400, body))
    expect(text).toBe('Discord answered 400: id=[redacted] token=[redacted]')
  })
})
