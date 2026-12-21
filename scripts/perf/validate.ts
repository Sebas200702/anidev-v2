/** Pure input validation for the benchmark CLI (paths, URLs, file names). */
import { isAbsolute, relative, resolve } from 'node:path'

/** Remote benchmark targets accepted by `--base` besides loopback. */
export const ALLOWED_REMOTE_ORIGINS: readonly string[] = ['https://anidev.app']

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]'])

/** Resolves `input` and requires it to stay inside one of `roots`. */
export function resolveInsideRoots(
  input: string,
  roots: readonly string[]
): string {
  const resolved = resolve(input)
  for (const root of roots) {
    const rel = relative(resolve(root), resolved)
    if (rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))) {
      return resolved
    }
  }
  throw new Error(
    'Path is outside the allowed roots (repository or system temp dir)'
  )
}

/** Strips leading and trailing `-` in linear time. */
function trimDashes(value: string): string {
  let start = 0
  let end = value.length
  while (start < end && value[start] === '-') start++
  while (end > start && value[end - 1] === '-') end--
  return value.slice(start, end)
}

/** Lowercases and reduces a name to `[a-z0-9-]`; never returns empty. */
export function sanitizeName(name: string): string {
  const clean = trimDashes(name.toLowerCase().replace(/[^a-z0-9-]+/g, '-'))
  return clean || 'page'
}

function parseHttpUrl(raw: string): URL {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error('Invalid URL')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Only http: and https: URLs are allowed')
  }
  return url
}

/** Validates the proxy's upstream: http(s) on a loopback host. */
export function parseProxyOrigin(raw: string): string {
  const url = parseHttpUrl(raw)
  if (!LOOPBACK_HOSTS.has(url.hostname)) {
    throw new Error('Proxy origin must be a loopback host')
  }
  return url.origin
}

/** Validates `--base`: allowlisted remote origin or loopback. */
export function parseBase(raw: string): { url: string; remote: boolean } {
  const url = parseHttpUrl(raw)
  if (ALLOWED_REMOTE_ORIGINS.includes(url.origin)) {
    return { url: url.origin, remote: true }
  }
  if (LOOPBACK_HOSTS.has(url.hostname)) {
    return { url: url.origin, remote: false }
  }
  throw new Error(
    `Base host is not allowed (remote allowlist: ${ALLOWED_REMOTE_ORIGINS.join(', ')}; or loopback)`
  )
}

/** Builds an upstream URL from a validated origin and an origin-form path. */
export function buildUpstreamUrl(
  origin: string,
  requestTarget: string
): string {
  if (
    !requestTarget.startsWith('/') ||
    requestTarget.startsWith('//') ||
    requestTarget.includes('\\')
  ) {
    throw new Error('Invalid request target')
  }
  const url = new URL(requestTarget, origin)
  if (url.origin !== new URL(origin).origin) {
    throw new Error('Request target escapes the origin')
  }
  return url.href
}
