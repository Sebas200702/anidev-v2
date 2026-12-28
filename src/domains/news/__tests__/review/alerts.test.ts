import { describe, expect, it } from 'vitest'
import { reviewAlerts } from '@news/services/review-pages/alerts'
import type { Doubt } from '@news/utils/news-doubts'
import { doubtDetail } from '@news/utils/news-doubts/labels'
import { shortReason } from '@news/utils/review-doubts'

const fields = [
  { key: 'title', text: 'Black Clover returns in May' },
  { key: 'standfirst', text: '' },
  {
    key: '0',
    text: 'Toshiyuki Morikawa voices Lucius in May. The manga ran 1 year in Jump.',
  },
]
const facts = [
  { name: 'Work', value: 'Black Clover', sources: [] },
  { name: 'Cast', value: 'Toshiyuki Morikawa as Lucius', sources: [] },
  { name: 'Date', value: 'Premiere of Black Clover: May', sources: [] },
]
const flag = (kind: string, quote: string): Doubt => ({
  code: 'flag',
  kind,
  quote,
})
const read = (doubts: Doubt[], over = {}) =>
  reviewAlerts({
    doubts,
    fields,
    facts,
    flags: [],
    warnings: 0,
    hasEntries: true,
    type: 'announcement',
    ...over,
  })
const labels = (alerts: { lines: { label: string }[] }[]) =>
  alerts.map((alert) => alert.lines.map((line) => line.label))

describe('reviewAlerts', () => {
  it('tells one alert per sentence, with its words under it', () => {
    const sentence = 'Toshiyuki Morikawa voices Lucius in May.'
    const { byField } = read([
      { code: 'unsupported', quote: sentence },
      flag('name', 'Morikawa'),
      flag('name', 'Lucius'),
      flag('name', 'Lucius'),
    ])
    const [alert, ...more] = byField.get('0') ?? []
    expect(more).toEqual([])
    expect(alert.sentence).toBe(sentence)
    expect(alert.lines.map((line) => [line.label, line.words])).toEqual([
      [
        'Name not found in the reported facts. Check it',
        ['Morikawa', 'Lucius'],
      ],
    ])
  })

  it('shows beside a sentence only the facts about it', () => {
    const { byField } = read([flag('name', 'Lucius'), flag('number', '1')])
    const [first, second] = byField.get('0') ?? []
    expect(first.facts?.map((f) => f.name)).toEqual(['Cast', 'Date'])
    expect(second.facts).toEqual([])
  })

  it('places a flag in the block it was raised for', () => {
    const flags = [{ kind: 'date', text: 'May', block: 0 }]
    const { byField } = read([flag('date', 'May')], { flags })
    expect([...byField.keys()]).toEqual(['0'])
  })

  it.each<[string, Doubt]>([
    [
      'a sentence found on the page',
      { code: 'unsupported', kind: 'found-person', quote: fields[0].text },
    ],
    ['a headline on the page', { code: 'unconfirmed', kind: 'found' }],
    [
      'somebody the text itself calls late',
      { code: 'deceased', kind: 'told', detail: 'Ann Lee: the sources say…' },
    ],
  ])('makes %s a detail, never an alarm', (_, doubt) => {
    expect(read([doubt])).toMatchObject({ blocking: 0, details: 1 })
  })

  it('tells apart what blocks from what is worth a look', () => {
    const found = read(
      [
        flag('name', 'Lucius'),
        flag('date', 'in May'),
        { code: 'no-entry' },
        { code: 'no-artwork' },
        { code: 'deceased', detail: 'A' },
        { code: 'unsupported', quote: 'Black Clover returns in May' },
        { code: 'read-from', detail: 'w5:hash' },
        { code: 'auto-off' },
      ],
      { flags: [{ kind: 'date', text: 'in May', block: 0 }] }
    )
    expect(found.whole.map((a) => a.isBlocking)).toEqual([true, true, false])
    // The headline is the main claim; a name of the text is a detail.
    expect(found.byField.get('title')?.[0].isBlocking).toBe(true)
    expect(found.byField.get('0')?.map((a) => a.isBlocking)).toEqual([true])
    expect([found.blocking, found.details]).toEqual([4, 1])
    expect(found.notes).toHaveLength(1)
  })

  it('does not block on a missing entry when there is none to pick', () => {
    const { whole } = read([{ code: 'no-entry' }], { hasEntries: false })
    expect(whole[0].isBlocking).toBe(false)
    expect(whole[0].lines[0].label).toMatch(/publish without one/)
  })

  it('tells what follows from a basic draft under it', () => {
    const doubts: Doubt[] = [
      { code: 'no-entry' },
      { code: 'template' },
      { code: 'type' },
      { code: 'no-artwork' },
    ]
    const alone = read(doubts, { hasEntries: false }).whole
    expect(alone.map((a) => [a.isBlocking, a.lines.length])).toEqual([
      [true, 1],
      [true, 3],
    ])
    expect(labels(alone)[1][0]).toMatch(/basic summary/)
    // An entry that waits to be picked stays its own, blocking, step.
    expect(read(doubts).whole.map((a) => a.isBlocking)).toEqual([
      true,
      true,
      true,
    ])
  })

  it('keeps reachable words that are gone and old stored checks', () => {
    const { whole } = read(
      [flag('name', 'Gone'), { code: 'headline', quote: 'Also gone' }],
      {}
    )
    expect(whole.flatMap((a) => a.lines.flatMap((l) => l.words))).toEqual([
      'Also gone',
      'Gone',
    ])
    expect(labels(read([], { warnings: 2 }).whole)).toEqual([
      ['2 checks of the text failed. Compare it with the sources'],
    ])
  })
})

describe('the words of an alert', () => {
  it('say what happened and what to do about stored reasons', () => {
    const why = 'No model could read the news on its source page'
    expect(doubtDetail({ code: 'unconfirmed', detail: why })).toBe(
      'The source page could not be checked automatically. Open a source and confirm it.'
    )
    const pick = 'Chosen among the candidates, to be confirmed: Ruri (anime)'
    expect(doubtDetail({ code: 'no-entry', detail: pick })).toBe(
      'Our pick is Ruri (anime). Confirm it with Choose entry, or pick another.'
    )
  })

  it('names one source only when there is one', () => {
    const doubts: Doubt[] = [{ code: 'unconfirmed' }]
    expect(shortReason(doubts, 'announcement', { sources: 2 })).toBe(
      'Main fact not verified'
    )
    expect(shortReason(doubts, 'announcement', { sources: 1 })).toBe(
      'Only one source'
    )
  })

  it('names what blocks before what is only a detail', () => {
    const doubts = [flag('name', 'A'), flag('date', 'May')]
    expect(shortReason(doubts)).toBe('Check the date')
    expect(shortReason([flag('name', 'A'), { code: 'no-entry' }])).toBe(
      'Pick a catalog entry'
    )
  })

  it('never calls ready what holds a sentence to check', () => {
    const doubts: Doubt[] = [{ code: 'unsupported', quote: 'x' }]
    expect(shortReason(doubts)).toBe('Check against sources')
    expect(
      shortReason([{ code: 'no-entry' }], 'obituary', { hasEntries: false })
    ).toBe('Obituary: confirm it')
  })
})
