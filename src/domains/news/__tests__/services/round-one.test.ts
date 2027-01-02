/** The first production round again: its real pages, drafts and answers. */
import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { composeStory } from '@news/services/composer'
import { unfitReader } from '@news/services/composer/unfit'
import { buildStoryInput } from '@news/utils/story-input'
import { withYears } from '@news/utils/support'
import { material } from '@news/__tests__/utils/story-material'
import {
  campDraft,
  courDraft,
  idolDraft,
} from '@news/__tests__/fixtures/round-drafts'
import { campPage } from '@news/__tests__/fixtures/round-pages'
import {
  authorNewsArticle,
  edit,
  env,
  reading,
  reset,
  state,
} from './gate-fakes'
import { campStory, courStory, idolStory, stored } from './round-stories'

const story = buildStoryInput(material())
const requests = () =>
  [authorNewsArticle, edit, reading].map(({ mock }) => mock.calls.length)
const noteOfCuts = () =>
  state.decided.find(({ code }) => code === 'cut')?.detail ?? ''

beforeEach(() => {
  edit.mockReset()
  reset()
  env.NEWS_AUTO_PUBLISH = 'false'
})

describe('the summary of story 203', () => {
  const TRUE =
    'A new visual reveals the April 1, 2027 debut on Tokyo MX, AT-X and BS11.'
  it('loses the cast no page calls new, alone or as a tail', async () => {
    campStory()
    await composeStory(7)
    expect(JSON.stringify(stored())).not.toMatch(/fresh voice cast/)
    expect(noteOfCuts()).toContain(campDraft.summary)
  })

  it('keeps its true sentence and loses the false one', async () => {
    campStory(`${TRUE} ${campDraft.falseCast}`)
    await composeStory(7)
    expect(stored().standfirst).toBe(TRUE)
    expect(noteOfCuts()).toContain(campDraft.falseCast)
    expect(noteOfCuts()).not.toContain('gave a date the page does not')
  })

  it('may not give the date another year', async () => {
    const wrong = campDraft.summary.replace('2027', '2028')
    campStory(wrong)
    await composeStory(7)
    expect(JSON.stringify(stored())).not.toContain('2028')
  })

  it.each([
    ['2027', null],
    ['2028', 'date'],
    ['2026', 'date'],
  ])('has only the year that follows from the page: %s', (year, reason) => {
    const sources = campPage.paragraphs
    const dated = sources.map((text) => withYears(text, campPage.date))
    const unfit = unfitReader(story, sources, new Map(), dated)
    const text = campDraft.summary.replace('2027', year)
    expect(unfit(text, 'standfirst', [], false).reason).toBe(reason)
  })

  it('is never the staff list when it has none', async () => {
    campStory(campDraft.falseCast)
    await composeStory(7)
    expect(stored().standfirst).not.toMatch(/Prop Design|FuRyu/)
    expect(stored().text).toContain(campDraft.staff)
  })
})

describe('story 199, the second cour of a season', () => {
  it.each([true, false])(
    'gives it nothing of the first: lost %s',
    async (is) => {
      courStory(is)
      await composeStory(7)
      const { standfirst, text, title } = stored()
      expect(title).toBe(courDraft.headline)
      expect(standfirst).toMatch(/cour 2.*premieres in July 2027/i)
      expect(text).toContain('Season 3 Cour 2 will premiere in July 2027.')
      expect(text).not.toMatch(/July 2027 on Tokyo MX|will stream the cour/)
      expect(text).not.toMatch(/New cast|Ai Kakuma/)
      expect(text).toContain('Ryosuke Shibuya directing the season')
      expect(text).toContain('The second cour will focus on this confrontation')
      expect(noteOfCuts()).toContain('told of the new part')
    }
  )
})

describe('the good draft of story 206', () => {
  it('comes out as it was written', async () => {
    idolStory()
    await composeStory(7)
    const { title, standfirst, texts } = stored()
    expect(title).toBe(idolDraft.headline)
    expect(standfirst).toBe(idolDraft.summary)
    expect(texts).toEqual(idolDraft.body)
    expect(noteOfCuts()).toBe('')
  })
})

describe('the requests of the round', () => {
  it.each([
    ['199', courStory, [1, 1, 2]],
    ['203', campStory, [1, 1, 2]],
    ['206', idolStory, [1, 0, 2]],
  ])('are no more than before: %s', async (_, tell, most) => {
    tell()
    await composeStory(7)
    requests().forEach((sent, at) => expect(sent).toBeLessThanOrEqual(most[at]))
  })
})
