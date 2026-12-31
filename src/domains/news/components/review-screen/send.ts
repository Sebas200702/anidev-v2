/**
 * One JSON call to a review route, as a message a person can read.
 *
 * @module domains/news/components/review-screen/send
 */
import { clientText } from '@shared/i18n/translate/client'

export interface Answer {
  ok: boolean
  status: number
  reason?: string
  message?: string
  warnings?: number
  /** Open alerts, and what a yes to them carries. */
  alerts?: string[]
  digest?: string
  /** Nobody could check the changed text. */
  unanswered?: boolean
  /** After a change of status. */
  version?: string
  /** A rewrite no model answered. */
  isPlain?: boolean
  purge?: 'purged' | 'skipped' | 'failed'
}

interface Envelope {
  data?: Omit<Answer, 'status'> | null
  error?: string
  meta?: { details?: { issues?: { path?: (string | number)[] }[] } }
}

const failure = (status: number, body: Envelope | null): string => {
  if (status === 404) {
    return clientText('You are not signed in as an editor any more.')
  }
  if (status === 429) {
    return clientText('Too many AI requests. Wait a minute.')
  }
  const fields = body?.meta?.details?.issues?.map((issue) =>
    issue.path?.filter((part) => part !== 'body').join(' ')
  )
  if (fields?.length) {
    return clientText('Check these fields (no HTML, not empty): {fields}.', {
      fields: fields.join(', '),
    })
  }
  return (
    body?.error ?? clientText('That did not work. Your text is still here.')
  )
}

export const send = async (
  method: 'POST' | 'PUT',
  url: string,
  payload: unknown
): Promise<Answer> => {
  try {
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const body = (await response.json().catch(() => null)) as Envelope | null
    const { status } = response
    if (body?.data) return { ...body.data, status }
    return { ok: false, status, message: failure(status, body) }
  } catch {
    const message = clientText('No connection. Your text is still here.')
    return { ok: false, status: 0, message }
  }
}
