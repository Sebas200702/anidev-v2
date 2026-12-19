/**
 * Bot and cross-site guard of the anonymous sign-in endpoint.
 *
 * @module domains/auth/services/anonymous/guard
 * @remarks
 * Every anonymous session is a database row, so only a real browser on this
 * site may create one: crawlers and scripted clients are refused by user
 * agent, and the request must be same-origin by `Sec-Fetch-Site` (modern
 * browsers) or, when that header is missing, by `Origin`.
 */
import { env } from '@config/env'
import { authForbidden } from '@shared/errors/auth-errors'

/** User agents of crawlers, scrapers and scripted HTTP clients. */
const CRAWLER_AGENT =
  /bot|crawl|spider|slurp|scrapy|facebookexternalhit|embedly|headless|phantomjs|lighthouse/i
const SCRIPTED_CLIENT_AGENT =
  /curl|wget|python-|httpclient|http-client|go-http|java\/|libwww|node-fetch|undici|axios|postman|insomnia/i

const isNonBrowserAgent = (agent: string): boolean =>
  CRAWLER_AGENT.test(agent) || SCRIPTED_CLIENT_AGENT.test(agent)

const originOf = (value: string | null | undefined): string | null => {
  if (!value) return null
  try {
    return new URL(value).origin
  } catch {
    return null
  }
}

const isSameOrigin = (request: Request): boolean => {
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite) return fetchSite === 'same-origin'
  const origin = originOf(request.headers.get('origin'))
  if (!origin) return false
  return (
    origin === originOf(request.url) || origin === originOf(env.APP_BASE_URL)
  )
}

/**
 * Throws `AUTH_FORBIDDEN` (403) unless the request comes from a browser on
 * this site.
 */
export const assertBrowserRequest = (request: Request): void => {
  const agent = request.headers.get('user-agent')?.trim() ?? ''
  if (!agent || isNonBrowserAgent(agent) || !isSameOrigin(request)) {
    throw authForbidden({ route: 'anonymous-sign-in' })
  }
}
