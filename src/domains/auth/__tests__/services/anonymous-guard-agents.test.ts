/**
 * User-agent verdicts of the anonymous guard: real browsers pass, automated
 * clients and empty agents are blocked, adversarial inputs stay linear.
 *
 * @module domains/auth/__tests__/services/anonymous-guard-agents
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_BASE_URL: 'http://localhost:4321',
  },
}))

const { assertBrowserRequest } = await import('@auth/services/anonymous/guard')

const blocked = (ua: string): boolean => {
  // Stub: real Headers reject non-Latin1 values, the guard only calls `get`.
  const values: Record<string, string> = {
    'sec-fetch-site': 'same-origin',
    'user-agent': ua,
  }
  const request = {
    url: 'http://localhost:4321/api/auth/anonymous',
    headers: { get: (name: string) => values[name.toLowerCase()] ?? null },
  } as unknown as Request
  try {
    assertBrowserRequest(request)
    return false
  } catch {
    return true
  }
}

const REAL_BROWSERS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  'Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0',
]

const NON_BROWSERS = [
  'Googlebot/2.1 (+http://www.google.com/bot.html)',
  'Mozilla/5.0 (compatible; bingbot/2.0)',
  'Mozilla/5.0 (compatible; Yahoo! Slurp)',
  'Mozilla/5.0 (compatible; Baiduspider/2.0)',
  'Scrapy/2.11 (+https://scrapy.org)',
  'facebookexternalhit/1.1',
  'Embedly/0.2',
  'Mozilla/5.0 HeadlessChrome/126.0',
  'PhantomJS/2.1.1',
  'Chrome-Lighthouse',
  'curl/8.5.0',
  'Wget/1.21',
  'python-requests/2.31',
  'Apache-HttpClient/4.5',
  'okhttp http-client',
  'Go-http-client/1.1',
  'Java/17.0.1',
  'libwww-perl/6.67',
  'node-fetch/1.0',
  'undici',
  'axios/1.7.2',
  'PostmanRuntime/7.37',
  'insomnia/9.0',
  'CURL',
  'GoogleBOT',
  'xX-WGET-Xx',
  'JAVA/8',
]

const TRICKY: Array<[string, boolean]> = [
  ['', true],
  [' ', true],
  ['\t\n', true],
  ['   curl   ', true],
  ['Mozilla/5.0 éè 日本語', false],
  ['abot', true],
  ['ro\u200bbot', true],
  ['java', false],
  ['python', false],
  ['go-htt', false],
  ['http client', false],
  ['bo', false],
  ['Mozilla/5.0 robot', true],
  ['Mozilla/5.0 Cubot', true],
  ['Mozilla/5.0 (compatible; İnsomnia)', false],
  ['K'.repeat(100_000), false],
  [`${'a'.repeat(100_000)}curl`, true],
]

describe('anonymous guard user-agent verdicts', () => {
  it.each(REAL_BROWSERS)('lets the real browser through: %s', (ua) => {
    expect(blocked(ua)).toBe(false)
  })

  it.each(NON_BROWSERS)('blocks the automated client: %s', (ua) => {
    expect(blocked(ua)).toBe(true)
  })

  it.each(TRICKY.map(([ua, verdict]) => [ua.slice(0, 40), ua, verdict]))(
    'edge input %j',
    (_label, ua, verdict) => {
      expect(blocked(ua as string)).toBe(verdict)
    }
  )
})
