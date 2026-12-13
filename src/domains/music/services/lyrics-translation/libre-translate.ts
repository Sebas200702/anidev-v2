/**
 * LibreTranslate-compatible HTTP translation provider.
 *
 * @module domains/music/services/lyrics-translation/libre-translate
 * @remarks
 * `POST {url}/translate` with `q`, `source`, `target`. Installs often lack a
 * direct model for every pair (e.g. ja to es), so a non-English source going
 * to Spanish is pivoted through English. Lines are sent as an array; if the
 * answer length differs, one retry sends them joined by newlines and splits
 * the answer back, and a second mismatch throws (alignment is never guessed).
 */
import type { TranslationProvider } from './provider'

/** Options of {@link createLibreTranslateProvider}. */
export interface LibreTranslateOptions {
  url: string
  apiKey?: string
  /** Injected in tests; defaults to the global `fetch`. */
  fetch?: typeof fetch
  timeoutMs?: number
}

const DEFAULT_TIMEOUT_MS = 15_000
const PIVOT = 'en'

/**
 * @param options - Service URL, optional key and fetch
 * @throws Error from `translate` on HTTP failure or a mismatched answer
 */
/** Drops the slashes that end a base URL. */
const trimTrailingSlashes = (value: string): string => {
  let end = value.length
  while (end > 0 && value[end - 1] === '/') end -= 1
  return value.slice(0, end)
}

export const createLibreTranslateProvider = ({
  url,
  apiKey,
  fetch: doFetch = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: LibreTranslateOptions): TranslationProvider => {
  const post = async (
    q: string | string[],
    source: string,
    target: string
  ): Promise<unknown> => {
    const response = await doFetch(`${trimTrailingSlashes(url)}/translate`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({
        q,
        source: source === 'und' ? 'auto' : source,
        target,
        format: 'text',
        ...(apiKey ? { api_key: apiKey } : {}),
      }),
    })
    if (!response.ok) throw new Error(`translation HTTP ${response.status}`)
    return ((await response.json()) as { translatedText?: unknown })
      .translatedText
  }

  const translateOnce = async (
    lines: string[],
    source: string,
    target: string
  ): Promise<string[]> => {
    const answer = await post(lines, source, target)
    if (Array.isArray(answer) && answer.length === lines.length)
      return answer.map(String)
    const joined = await post(lines.join('\n'), source, target)
    const split = typeof joined === 'string' ? joined.split('\n') : []
    if (split.length !== lines.length)
      throw new Error('translation answer does not match the request')
    return split
  }

  return {
    async translate(lines, { source, target }) {
      if (target === 'es' && source !== PIVOT && source !== 'es') {
        const pivoted = await translateOnce(lines, source, PIVOT)
        return translateOnce(pivoted, PIVOT, target)
      }
      return translateOnce(lines, source, target)
    },
  }
}
