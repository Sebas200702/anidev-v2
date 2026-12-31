/**
 * The pages of a reading, read again before publishing: changed, gone, or
 * without an answer in time. Nothing of them is kept.
 *
 * @module domains/news/services/source-pages/check
 */
import { toSourcePage } from '@news/mappers/source-page'
import { pageHash } from '@news/utils/evidence'
import type { StorySignal } from '@news/utils/story-input'
import { logger } from '@utils/logger-util'
import { isOn, readable } from './readable'
import { pageReader } from './reader'

export const CHECK_BUDGET_MS = 5000

export interface PageCheck {
  changed: { url: string; state: 'changed' | 'gone' }[]
  /** No answer: never a reason to hold a publish. */
  unchecked: string[]
}

type State = 'same' | 'changed' | 'gone' | 'unchecked'

const stateOf = async (
  { url, hash }: { url: string; hash: string },
  wanted: ReturnType<typeof readable>
): Promise<State> => {
  const own = wanted.find((one) => one.url === url)
  if (!own || !isOn()) return 'unchecked'
  const { signal, outlet } = own
  try {
    const page = toSourcePage(await pageReader(url, outlet), {
      bodyClass: outlet.body,
      title: signal.title,
      outlet: outlet.host,
      sourceName: signal.sourceName,
      date: '',
      budget: wanted.length,
    })
    if (page.paragraphs.length <= 1) return 'gone'
    return pageHash(page.paragraphs) === hash ? 'same' : 'changed'
  } catch (error) {
    const { message = '', name } = error as Error
    if (/^HTTP (404|410)$/.test(message)) return 'gone'
    logger.warn({ outlet: outlet.host, reason: name }, 'News page not checked')
    return 'unchecked'
  }
}

export const checkPages = async (
  recorded: { url: string; hash: string }[],
  signals: StorySignal[],
  budgetMs = CHECK_BUDGET_MS
): Promise<PageCheck> => {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<State>((done) => {
    timer = setTimeout(() => done('unchecked'), budgetMs)
  })
  const wanted = readable(signals)
  const states = await Promise.all(
    recorded.map(async (page) => ({
      url: page.url,
      state: await Promise.race([stateOf(page, wanted), late]),
    }))
  )
  clearTimeout(timer)
  return {
    changed: states.flatMap(({ url, state }) =>
      state === 'changed' || state === 'gone' ? [{ url, state }] : []
    ),
    unchecked: states.flatMap(({ url, state }) =>
      state === 'unchecked' ? [url] : []
    ),
  }
}
