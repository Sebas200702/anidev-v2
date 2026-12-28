/** The line above the article and the queue label say the same thing. */
import { describe, expect, it } from 'vitest'
import { reviewAlerts } from '@news/services/review-pages/alerts'
import type { NewsStoryType } from '@news/types'
import type { Doubt, DoubtCode } from '@news/utils/news-doubts'
import { shortReason } from '@news/utils/review-doubts'

/** A new code must be added here, and then pass. */
const CODES: Record<DoubtCode, true> = {
  flag: true,
  template: true,
  type: true,
  'no-entry': true,
  adult: true,
  language: true,
  empty: true,
  'no-artwork': true,
  reading: true,
  'no-reading': true,
  'sources-changed': true,
  error: true,
  'auto-off': true,
  'daily-limit': true,
  headline: true,
  unconfirmed: true,
  contact: true,
  orders: true,
  deceased: true,
  unsupported: true,
  'no-facts': true,
  'facts-changed': true,
  'read-from': true,
  cut: true,
  checked: true,
}
const SILENT = ['checked', 'auto-off', 'daily-limit', 'read-from']
const fields = [{ key: 'title', text: 'A title' }]

const read = (doubts: Doubt[], type: NewsStoryType, hasEntries = true) => ({
  alerts: reviewAlerts({
    doubts,
    fields,
    facts: [],
    flags: [],
    warnings: 0,
    hasEntries,
    type,
  }),
  label: shortReason(doubts, type, { hasEntries, title: 'A title' }),
})

describe.each(['announcement', 'obituary'] as const)('a %s', (type) => {
  it.each(Object.keys(CODES) as DoubtCode[])('agrees on %s', (code) => {
    const { alerts, label } = read([{ code }], type)
    const shown = alerts.blocking + alerts.details
    const isSilent = SILENT.includes(code) && type !== 'obituary'
    expect(label === 'Ready to publish').toBe(shown === 0)
    expect(shown === 0).toBe(isSilent)
    if (alerts.blocking === 0) return
    // What the label names is among what blocks.
    const only = read([{ code }, { code: 'no-artwork' }], type)
    expect(only.label).toBe(label)
  })
})

describe('what always blocks', () => {
  it('is an obituary, even with nothing else to say', () => {
    expect(read([], 'obituary').alerts.blocking).toBe(1)
    expect(read([], 'obituary').label).toBe('Obituary: confirm it')
  })

  it('is a basic draft, and an obituary one says both', () => {
    const doubts: Doubt[] = [{ code: 'template' }, { code: 'type' }]
    const { alerts } = read(doubts, 'obituary', false)
    expect(alerts.whole.map((a) => a.lines[0].label)).toEqual([
      'Not published: the story is about a death. Confirm it',
      'This is only a basic summary. Rewrite it or complete it by hand',
    ])
    expect(alerts.blocking).toBe(2)
  })
})

describe('one sentence', () => {
  const sentence = 'It will debut on TBS on January 7, 2027.'
  const facts = [
    { name: 'Date', value: 'Premiere of Show: January 7, 2027', sources: [] },
  ]
  const doubts: Doubt[] = [
    { code: 'flag', kind: 'date', quote: 'January 7, 2027' },
    { code: 'flag', kind: 'phrase', quote: 'will debut' },
    { code: 'unsupported', quote: sentence },
  ]
  const of = (given: typeof facts) =>
    reviewAlerts({
      doubts,
      fields: [{ key: '0', text: sentence }],
      facts: given,
      flags: [],
      warnings: 0,
      hasEntries: true,
      type: 'announcement',
    }).byField.get('0') ?? []

  it('has one heading, the most serious, and its words in one line', () => {
    const [alert] = of([])
    expect(alert.lines).toEqual([
      {
        label: 'Date not found in the reported facts. Check it',
        words: ['will debut', 'January 7, 2027'],
      },
    ])
    expect(alert.isBlocking).toBe(true)
  })

  it('does not call a reported date missing', () => {
    const [alert] = of(facts)
    expect(alert.lines[0].label).toBe(
      'These words say more than the facts. Soften or cut them'
    )
    expect(alert.facts).toEqual(facts)
    expect(alert.isBlocking).toBe(false)
  })
})

describe('a death', () => {
  const fields = [
    { key: 'title', text: 'A film' },
    { key: '0', text: 'It opens. Wakana Yamazaki voices Ran.' },
  ]
  const detail =
    'Wakana Yamazaki: the sources say this person has died. Check by hand how the text names them and who has the role now'

  it('comes first, names the person and marks their sentence', () => {
    const alerts = reviewAlerts({
      doubts: [{ code: 'no-entry' }, { code: 'deceased', detail }],
      fields,
      facts: [],
      flags: [],
      warnings: 0,
      hasEntries: true,
      type: 'announcement',
    })
    const [first] = alerts.whole
    expect(first.lines[0]).toMatchObject({
      label: 'The sources say Wakana Yamazaki has died',
      detail: 'Check how the text names them and who has the role now',
    })
    expect(first.sentence).toBe('Wakana Yamazaki voices Ran.')
    expect(alerts.marks.get('0')).toEqual(['Wakana Yamazaki voices Ran.'])
  })
})
