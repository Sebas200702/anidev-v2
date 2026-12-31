/** The stored draft of a model says nothing twice. */
import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { composeStory } from '@news/services/composer'
import {
  authored,
  authorNewsArticle,
  claim,
  director,
  edit,
  env,
  repo,
  reset,
  state,
  supported,
} from './gate-fakes'

beforeEach(() => {
  edit.mockReset()
  reset()
  env.NEWS_AUTO_PUBLISH = 'false'
})

const told = 'Sousou no Frieren premieres on January 15, 2027.'
const again = 'The series premieres on January 15.'
const own = 'Keiichiro Saito is the director.'

describe('a draft with a sentence said twice', () => {
  it('is stored without it, and no doubt quotes it', async () => {
    const [part] = supported.output.body
    authorNewsArticle.mockResolvedValue(
      authored([claim, director], {
        ...supported.output,
        standfirst: '',
        body: [
          { ...part, text: `${own} ${told}` },
          { ...part, text: again },
        ],
      })
    )
    await composeStory(7)

    const { body } = repo.insertDraft.mock.calls[0][1]
    expect(JSON.stringify(body)).not.toContain(again)
    expect(state.decided.filter(({ quote }) => quote === again)).toEqual([])
  })
})
