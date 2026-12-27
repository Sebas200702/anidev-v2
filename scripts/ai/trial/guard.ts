/**
 * Wraps `fetch`, which the SDK reads at call time: every request of the module
 * is budgeted and observed without a second client.
 */
import { redact } from './redact'
import { refusalOf, save, state } from './state'

export interface Body {
  choices?: {
    finish_reason?: string
    message?: { content?: string; tool_calls?: unknown[] }
  }[]
  error?: unknown
  errors?: unknown
  message?: unknown
  usage?: unknown
  model?: string
  data?: unknown
  [index: number]: { error?: unknown }
}

export interface Seen {
  status?: number
  headerMs?: number
  bodyMs?: number
  headers: Record<string, string>
  headerNames: string[]
  body: Body | string
  sentThoughtSignature: boolean
}

const LIMIT_HEADER =
  /ratelimit|rate-limit|retry-after|quota|neuron|x-usage|cost/i
const GAP_MS: Record<string, number> = { ovhcloud: 31_000, zai: 13_000 }
const lastSent: Record<string, number> = {}

export const session = { provider: '', baseUrl: '', seen: [] as Seen[] }

const realFetch = globalThis.fetch

const parse = (text: string) => {
  const clean = redact(text)
  try {
    return JSON.parse(clean)
  } catch {
    return clean.slice(0, 600)
  }
}

const guarded = async (
  input: Parameters<typeof fetch>[0],
  init?: RequestInit
) => {
  const { provider, baseUrl } = session
  const url = input instanceof Request ? input.url : String(input)
  if (!url.startsWith(`${baseUrl}/`)) throw new Error('foreign url refused')
  const refusal = refusalOf(provider)
  if (refusal) throw new Error(refusal)
  const wait = Math.max(
    (state.blockedUntil[provider] ?? 0) - Date.now(),
    (lastSent[provider] ?? 0) + (GAP_MS[provider] ?? 3000) - Date.now()
  )
  if (wait > 0) await new Promise((done) => setTimeout(done, wait))
  state.spent[provider] = (state.spent[provider] ?? 0) + 1
  save()
  lastSent[provider] = Date.now()
  const startedAt = performance.now()
  const elapsed = () => Math.round(performance.now() - startedAt)
  const seen: Seen = {
    headers: {},
    headerNames: [],
    body: '',
    sentThoughtSignature: String(init?.body).includes('thought_signature'),
  }
  session.seen.push(seen)
  const response = await realFetch(input, { ...init, redirect: 'error' })
  seen.status = response.status
  seen.headerMs = elapsed()
  for (const [name, value] of response.headers) {
    seen.headerNames.push(name)
    if (LIMIT_HEADER.test(name)) seen.headers[name] = redact(value)
  }
  const text = await response.text()
  seen.bodyMs = elapsed()
  seen.body = parse(text)
  if ([401, 402, 403].includes(response.status)) {
    state.stopped[provider] = `HTTP ${response.status}`
  }
  if (response.status === 429) {
    const after = Number(response.headers.get('retry-after'))
    state.blockedUntil[provider] = Date.now() + (after || 60) * 1000
  }
  save()
  return new Response(text, {
    status: response.status,
    headers: response.headers,
  })
}

export const installGuard = () => {
  globalThis.fetch = guarded as typeof fetch
}
