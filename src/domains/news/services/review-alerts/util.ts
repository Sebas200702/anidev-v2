/**
 * The stored doubts as an editor reads them: one alert per sentence, blocking
 * ones apart, each text told once. Nothing is left out. Pure.
 *
 * @module domains/news/services/review-alerts/util
 */
import type { Doubt, DoubtCode } from '@news/utils/news-doubts'
import { doubtLabel } from '@news/utils/news-doubts/labels'
import type { NewsStoryType } from '@news/types'
import {
  asHeld,
  isBlocking,
  rankOf,
  type Story,
} from '@news/utils/review-doubts'
import { namedIn } from './named'
import { foldBasic } from './basic'
import { evidence } from './evidence'
import { placer } from './place'
import { NOTES, wordsOf } from './severity'
import type { Alert, AlertLine, Alerts, AlertsInput } from './types'

interface Group {
  key?: string
  sentence?: string
  doubts: Doubt[]
  codes: Set<DoubtCode>
}

/**
 * About a sentence: one heading, the most serious, with every word under it.
 * About the whole article: one line per reason.
 */
const alertOf = (
  { sentence, doubts }: Group,
  story: Story,
  type: NewsStoryType
): Alert => {
  const sorted = [...doubts].sort((a, b) => rankOf(a, story) - rankOf(b, story))
  const isBlocked = doubts.some((doubt) => isBlocking(doubt, story))
  const lines: AlertLine[] = []
  for (const doubt of sorted) {
    const { label, detail } = wordsOf(doubt, story, type)
    let line = sentence ? lines[0] : lines.find((l) => l.label === label)
    if (!line) {
      line = { label, words: [], ...(detail && { detail }) }
      lines.push(line)
    } else if (detail && !line.detail?.includes(detail)) {
      line.detail = [line.detail, detail].filter(Boolean).join(' ')
    }
    const { quote } = doubt
    const isWord = quote && quote !== sentence
    if (isWord && !line.words.includes(quote)) line.words.push(quote)
  }
  // The words in the order the sentence has them.
  const at = (word: string) => sentence?.indexOf(word) ?? 0
  for (const line of lines) line.words.sort((a, b) => at(a) - at(b))
  return { isBlocking: isBlocked, lines, ...(sentence && { sentence }) }
}

export const reviewAlerts = (input: AlertsInput): Alerts => {
  const { fields, facts, flags, warnings, hasEntries, type } = input
  const doubts = asHeld(input.doubts, type)
  const title = fields.find(({ key }) => key === 'title')?.text
  const story = { hasEntries, title, facts }
  const place = placer(fields, flags)
  const groups = new Map<string, Group>()
  const notes: string[] = []
  const marks = new Map<string, string[]>()
  const mark = (key: string, sentence: string) =>
    marks.set(key, [...new Set([...(marks.get(key) ?? []), sentence])])
  /** One per sentence; without one, per thing that is wrong. */
  const groupOf = (doubt: Doubt): Group => {
    const at = place(doubt)
    const id = at
      ? `${at.key}\n${at.sentence}`
      : wordsOf(doubt, story, type).label
    const group = groups.get(id) ?? {
      ...at,
      doubts: [],
      codes: new Set<DoubtCode>(),
    }
    groups.set(id, group)
    return group
  }
  for (const doubt of doubts) {
    // Not a doubt: what the facts were when the draft was written.
    if (doubt.code === 'read-from') continue
    if (NOTES.has(doubt.code)) {
      notes.push(doubtLabel(doubt))
      continue
    }
    const group = groupOf(doubt)
    group.doubts.push(doubt)
    group.codes.add(doubt.code)
    for (const { key, sentence } of namedIn(doubt, fields)) {
      group.sentence ??= sentence
      mark(key, sentence)
    }
    // Text a person changed is seen on the page, not only in the details.
    if (doubt.kind === 'unchecked' && group.key && group.sentence) {
      mark(group.key, group.sentence)
    }
  }
  const all = [...groups.values()].map((group) => ({
    ...group,
    rank: Math.min(...group.doubts.map((doubt) => rankOf(doubt, story))),
    alert: alertOf(group, story, type),
  }))
  all.sort((a, b) => a.rank - b.rank)
  const whole = foldBasic(all.filter((group) => !group.key))
  if (warnings > 0 && !doubts.some((doubt) => doubt.code === 'flag')) {
    const label = `${warnings} checks of the text failed. Compare it with the sources`
    whole.push({ isBlocking: false, lines: [{ label, words: [] }] })
  }
  const about = evidence(facts)
  const byField = new Map<string, Alert[]>()
  for (const { key, alert } of all) {
    if (!key) continue
    alert.facts = about(alert.sentence ?? '')
    byField.set(key, [...(byField.get(key) ?? []), alert])
  }
  const shown = [...whole, ...[...byField.values()].flat()]
  const blocking = shown.filter((alert) => alert.isBlocking).length
  const details = shown.length - blocking
  return { byField, whole, blocking, details, marks, notes }
}
