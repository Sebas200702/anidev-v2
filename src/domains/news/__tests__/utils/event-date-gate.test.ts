/** The date of an event is no premiere, whatever the article says. */
import '@news/__tests__/services/gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { composeStory } from '@news/services/composer'
import {
  authored,
  authorNewsArticle,
  claim,
  env,
  repo,
  reset,
  state,
  supported,
} from '@news/__tests__/services/gate-fakes'

beforeEach(() => {
  reset()
  env.NEWS_AUTO_PUBLISH = 'false'
})

const WHO = 'Keiichiro Saito is the director.'
const stored = () => repo.insertDraft.mock.calls[0][1]

describe('an event told as a premiere', () => {
  it('is cut, and the rest waits for a person', async () => {
    state.facts = {
      labelled: true,
      events: ['new-season'],
      eventWork: 'Sousou no Frieren',
      eventSeason: '2',
      dated: ['event|2027-07|Sousou no Frieren season 2'],
    }
    const wrong = 'Season 2 premieres in July 2027.'
    // What names nothing falls with the date, as part of the third.
    const text = `${WHO} ${WHO} ${wrong} The studio has said no more. ${WHO} ${WHO}`
    const [part] = supported.output.body
    authorNewsArticle.mockResolvedValue(
      authored([{ ...claim, value: '2027-02-20' }], {
        headline: 'Frieren returns',
        standfirst: '',
        body: [{ ...part, text }],
      })
    )
    await composeStory(7)

    expect(stored().composedBy).toBe('model')
    expect(JSON.stringify(stored().body)).not.toContain('premieres in July')
    expect(state.decided).toContainEqual({
      code: 'flag',
      kind: 'date',
      quote: 'July 2027',
    })
  })
})
