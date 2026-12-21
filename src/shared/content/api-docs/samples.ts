/**
 * Builds request URLs and copy-paste code samples for an endpoint.
 *
 * @module shared/content/api-docs/samples
 * @remarks Pure functions shared by the page (server) and the Try-it island.
 */
import type { CodeSample } from './types'

/**
 * Fills a `/path/:param` template and appends the non-empty query values.
 *
 * @param template - Path relative to the API base, e.g. `/anime/:malId`
 * @param path - Values of the path params; a missing one stays as `:name`
 * @param query - Query values; blank ones are skipped
 */
export const buildRequestPath = (
  template: string,
  path: Readonly<Record<string, string>>,
  query: Readonly<Record<string, string>>
): string => {
  const filled = template.replace(/:([A-Za-z]\w*)/g, (match, name: string) =>
    path[name] ? encodeURIComponent(path[name]) : match
  )
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value.trim() !== '') search.set(key, value)
  }
  const text = search.toString()
  return text ? `${filled}?${text}` : filled
}

/** Joins the API base URL and a request path. */
export const buildRequestUrl = (base: string, requestPath: string): string =>
  `${base}${requestPath}`

/**
 * curl, JavaScript (`fetch`) and Python (`requests`) samples of one GET.
 *
 * @param url - Absolute request URL
 * @example
 * ```typescript
 * buildSamples('https://anidev.app/api/anime/1')[0].code
 * // curl "https://anidev.app/api/anime/1"
 * ```
 */
export const buildSamples = (url: string): CodeSample[] => {
  const curlUrl = url.replaceAll('"', '%22')
  return [
    { language: 'curl', label: 'curl', code: `curl "${curlUrl}"` },
    {
      language: 'javascript',
      label: 'JavaScript',
      code: [
        `const res = await fetch(${JSON.stringify(url)})`,
        'const { data, meta } = await res.json()',
      ].join('\n'),
    },
    {
      language: 'python',
      label: 'Python',
      code: [
        'import requests',
        '',
        `res = requests.get(${JSON.stringify(url)}, timeout=10)`,
        'payload = res.json()',
      ].join('\n'),
    },
  ]
}
