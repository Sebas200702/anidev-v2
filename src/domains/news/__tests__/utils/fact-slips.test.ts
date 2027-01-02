/** Errors of real drafts that no reader caught. */
import { describe, expect, it } from 'vitest'
import { campDraft } from '@news/__tests__/fixtures/round-drafts'
import { campPage } from '@news/__tests__/fixtures/round-pages'
import { rightCast, rightYears, slipIn } from '@news/utils/fact-slips'

const MUNCHKIN = [
  'Bandai Namco Filmworks announced two more cast members for the anime on Thursday.',
  'The anime will premiere on January 7, 2027 at 24:30 (effectively, January 8, 2027 at 12:30 a.m.). It was delayed just one month before the original debut date.',
]
const SAINT = [
  'A special event will be held in Tokyo on July 11, 2027. The following members will appear:',
]
const CLOVER = [
  'The Season 3 release date, main staff and streaming platforms have not been announced yet.',
  'Black Clover Season 2 premiered on October 3, 2026. Studio Pierrot returned to animate the season.',
]
const BOX = [
  'Daisuke Sako took over as director from Yuichiro Yano.',
  'The first season debuted in October 2024. The second season premiered on October 4, 2026.',
]

describe('rightYears', () => {
  it('gives a day the year its page gives it', () => {
    expect(rightYears('It debuts on January 8, 2026 in Japan.', MUNCHKIN)).toBe(
      'It debuts on January 8, 2027 in Japan.'
    )
  })

  it('reads a date written without its comma', () => {
    expect(rightYears('It aired on January 8 2026.', MUNCHKIN)).toBe(
      'It aired on January 8, 2027.'
    )
  })

  it('rights a date that names its day first', () => {
    expect(rightYears('Out on 8 January 2026.', MUNCHKIN)).toBe(
      'Out on 8 January 2027.'
    )
  })

  it('leaves a year a page holds, and a day no page holds', () => {
    const held = 'It premiered on October 3, 2026.'
    const unknown = 'It ran until March 5, 2019.'
    expect(rightYears(held, CLOVER)).toBe(held)
    expect(rightYears(unknown, CLOVER)).toBe(unknown)
  })
})

describe('slipIn', () => {
  it.each([
    ['Otherworldly Munchkin adds ten new voice actors', MUNCHKIN],
    ['It was postponed by a month to improve quality.', MUNCHKIN],
    ['New cast members were also disclosed.', SAINT],
    ['Studio Pierrot is again handling animation production.', CLOVER],
    ['The first two seasons aired in October 2024.', BOX],
    ['Daisuke Sako replaces Yuichiro Yano as director.', BOX],
    ['Staff changes include a new director and animation studio.', BOX],
    [
      'Studio Pierrot, the studio behind the earlier seasons, will return to animate the season.',
      CLOVER,
    ],
    ['The staff of the final season includes Ayataka Tanemura.', CLOVER],
  ])('doubts %s', (sentence, pages) => {
    expect(slipIn(sentence, pages)).toEqual(expect.any(String))
  })

  it.each([
    ['Bandai Namco announced two new cast members.', MUNCHKIN],
    ['It was delayed one month before its original date.', MUNCHKIN],
    ['The cast will appear at a Tokyo event.', SAINT],
    ['Studio Pierrot animated the second season.', CLOVER],
    ['No main staff has been announced yet.', CLOVER],
    ['The second season premiered on October 4, 2026.', BOX],
    ['Daisuke Sako took over as director for the second season.', BOX],
    ['Daisuke Sako directs the series at TNK.', MUNCHKIN],
  ])('takes %s', (sentence, pages) => {
    expect(slipIn(sentence, pages)).toBeNull()
  })
})

describe('a claim of new cast', () => {
  const CLAIMS = [
    campDraft.summary,
    campDraft.falseCast,
    'The season has a brand-new cast.',
    'An all-new voice cast takes part.',
    'A different cast takes the roles.',
    'The fourth season brings new voices.',
  ]
  const RETURN = 'The returning cast for the new season includes:'
  it.each(CLAIMS)('is denied by a page whose cast returns: %s', (said) => {
    expect(slipIn(said, campPage.paragraphs)).toMatch(/new cast/)
    expect(slipIn(said, [RETURN, 'Ann Roe as Mia'])).toMatch(/new cast/)
  })

  it.each([
    "The season's new cast members include:",
    'Ann Roe joins the cast as Mia.',
    'The returning cast is joined by Ann Roe as Mia.',
  ])('stands on a page that announces additions: %s', (line) => {
    for (const said of CLAIMS) {
      expect(slipIn(said, [...campPage.paragraphs, line])).toBeNull()
    }
  })

  it('is no fresh visual', () => {
    const said = 'A fresh visual shows the cast of the season.'
    expect(slipIn(said, campPage.paragraphs)).toBeNull()
  })
})

const VOICES = ['Kazuki Ura as Yukito Kirihara', 'Yūichirō Umehara as Jaraza']

describe('rightCast', () => {
  it('drops a voice given a role the pages give another', () => {
    expect(
      rightCast(
        'The voices are Kazuki Ura as Yukito Kirihara, Yūichirō Umehara as Jaraza and Naoya Fukushi as Jaraza.',
        VOICES
      )
    ).toBe(
      'The voices are Kazuki Ura as Yukito Kirihara and Yūichirō Umehara as Jaraza.'
    )
  })

  it('leaves no comma of a list that had one before its and', () => {
    expect(
      rightCast(
        'Kazuki Ura as Yukito Kirihara, Yūichirō Umehara as Jaraza, and Naoya Fukushi as Jaraza.',
        VOICES
      )
    ).toBe('Kazuki Ura as Yukito Kirihara and Yūichirō Umehara as Jaraza.')
  })

  it('keeps a pair the pages give, and a role they never give', () => {
    const said = 'Yuichiro Umehara as Jaraza and Aoi Yuki as Selena Sherwood.'
    expect(rightCast(said, VOICES)).toBe(said)
  })
})

const GUESTS = [
  'A special event will be held in Tokyo. The following members will appear:',
  'The series now has over 5 million copies in circulation.',
]

describe('slipIn, of a season whose voices only attend an event', () => {
  it.each([
    'These performers will return to voice their characters in the upcoming season.',
    'Season 2 features Shion Wakayama as Fia.',
    'The anime adaptation was announced in March 2025 and has amassed over 5 million copies.',
  ])('doubts %s', (sentence) => {
    expect(slipIn(sentence, GUESTS)).not.toBeNull()
  })

  it.each([
    'The voices will appear at the event.',
    'The novels behind the anime have over 5 million copies.',
  ])('accepts %s', (sentence) => {
    expect(slipIn(sentence, GUESTS)).toBeNull()
  })

  it('accepts a return a page tells', () => {
    const pages = [...GUESTS, 'The main cast returns for the sequel.']
    expect(slipIn('The cast will return.', pages)).toBeNull()
  })
})
