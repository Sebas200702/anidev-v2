/** Failures of a live pass, told with invented names. */
import { describe, expect, it } from 'vitest'
import { animeEntry, material } from '@news/__tests__/utils/story-material'
import { meaningFlags, tellsEventAsStart } from '@news/utils/news-meaning'
import { copiedRun, factsOfReading } from '@news/utils/source-claims'
import { buildStoryInput } from '@news/utils/story-input'
import { faultFinder } from '@news/utils/support/faults'

const built = buildStoryInput(material({ entries: [animeEntry()] }))
const work = 'Lantern Saint'
const story = {
  ...built,
  work,
  subject: work,
  nativeTitle: null,
  aliases: [],
  claims: [],
  events: ['new-season' as const],
  input: { ...built.input, facts: [], catalog: [] },
} as never

const places = (lines: string[]) =>
  lines.map((text, at) => ({ id: `S1P${at + 1}`, text }))

describe('a date of an event', () => {
  const told = {
    ...(story as object),
    season: '2',
    relation: null,
    eventName: null,
    catalogDates: [],
    sourceNames: [],
    dates: [{ role: 'event', value: '2027-07-11', subject: work }],
  } as never
  const isCut = (text: string) =>
    meaningFlags(told, text, 'headline').some((flag) =>
      tellsEventAsStart(told, [flag])
    )

  it('stays in a headline that names the season and the event', () => {
    expect(
      isCut('Lantern Saint Season 2 announced with a July 2027 cast event')
    ).toBe(false)
  })

  it('is still no start of the season', () => {
    expect(isCut('Season 2 premieres in July 2027 with a cast event')).toBe(
      true
    )
  })
})

describe('a grave word of the plot', () => {
  const page = [
    'Lantern Saint Gets Second Season',
    'The publisher describes the story:',
    'Mira is a knight born to knights. She meets a dragon and a deadly injury makes her remember her past life as a Great Saint who defeated the Demon King.',
  ]
  const find = faultFinder(places(page), story)

  it('is no fault for a near-death of a character', () => {
    expect(
      find(
        'After a near-death encounter with a dragon, she recovers the memories of her past life as a Great Saint who once defeated the Demon King.'
      )
    ).not.toBe('grave')
  })

  it('stays one for somebody real', () => {
    expect(find('Toma Ikeda had a near-death accident.')).toBe('grave')
  })
})

describe('names on the page', () => {
  const find = faultFinder(
    places([
      'Lantern Saint Anime Reveals Video',
      'Haru Senda and Toma Ikeda also join the cast as Gardo and Mira, respectively.',
      'The additional staff members are: Editing: Rei Okada',
      'A second season has been green-lit, a sequel.',
    ]),
    story
  )

  it.each([
    'Furthermore, Haru Senda joins the cast as Gardo alongside Toma Ikeda as Mira.',
    'Prior to the season, Toma Ikeda was cast as Mira.',
    'The series will return for a second season.',
  ])('are not absent: %s', (text) => {
    expect(find(text)).not.toBe('absent')
  })

  it('join by being listed as additional staff', () => {
    const listed = faultFinder(
      places(['The additional staff members are:', 'Editing: Rei Okada']),
      story
    )
    expect(listed('Rei Okada joins as editor.')).not.toBe('absent')
  })

  it('still miss a stranger', () => {
    expect(find('Furthermore, Kai Mori joins the cast.')).toBe('absent')
  })
})

describe('credit lines', () => {
  const copied = (text: string) => copiedRun([text], [text], [])

  it.each([
    'The original light novel series is written by Touya with illustrations by chibi.',
    'Shonengahosha will issue the tenth compiled volume on January 29, 2027.',
    'Seven Seas publishes both the light novels and the manga in English.',
  ])('are no copy: %s', (text) => {
    expect(copied(text)).toBeNull()
  })

  it('does not excuse a told sentence', () => {
    expect(
      copied(
        'The siblings live under one roof for the first time in centuries.'
      )
    ).not.toBeNull()
  })
})

describe('the reading of pages', () => {
  const page = (number: number, lines: string[]) => ({
    number,
    sourceName: `Outlet ${number}`,
    paragraphs: lines,
  })
  const labelled = {
    ...(story as object),
    events: ['staff'],
    claims: [],
    conflicts: [],
    about: [],
    deceased: [],
  } as never
  const read = (pages: unknown[]) =>
    factsOfReading(
      { main: null, claims: [] } as never,
      pages as never,
      labelled
    )

  it('reads its main fact where the headline speaks of more staff', () => {
    const found = read([
      page(1, [
        'Lantern Saint Anime Unveils More Staff',
        'The additional Lantern Saint staff members are:',
        'Editing: Rei Okada',
      ]),
    ])
    expect(found?.isMainRead).toBe(true)
  })

  it('tells that two pages give another number of copies', () => {
    const found = read([
      page(1, [
        'Lantern Saint Anime Unveils More Staff',
        'Editing: Rei Okada',
        'The series has more than 3.5 million copies in circulation.',
      ]),
      page(2, [
        'Lantern Saint staff',
        'It now has over 5 million copies in circulation.',
      ]),
    ])
    expect(found?.facts.conflicts).toContain(
      'Two numbers of copies were read: 3.5 million and 5 million'
    )
  })
})

describe('a sentence about credits of a list', () => {
  const find = faultFinder(
    places([
      'Lantern Saint Anime Reveals Video',
      'The additional staff members are:',
      'Editing: Rei Okada',
      'Sound Director: Kai Mori',
    ]),
    story
  )

  it.each([
    'Rei Okada handles editing, and Kai Mori acts as sound director.',
    'Kai Mori joins as sound director.',
  ])('is supported: %s', (text) => {
    expect(find(text)).toBeNull()
  })

  it('still names a job the list does not give', () => {
    expect(find('Rei Okada joins as director.')).not.toBeNull()
  })

  it('takes no opening participle for a name', () => {
    expect(find('Armed with editing, Rei Okada stays.')).not.toBe('absent')
    expect(find('Cursed with youth, the pair wait.')).not.toBe('absent')
  })
})
