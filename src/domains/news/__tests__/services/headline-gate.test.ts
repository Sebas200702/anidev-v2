/** The stored title of a model names the work, or code writes it. */
import './gate-mocks'
import { beforeEach, describe, expect, it } from 'vitest'
import { composeStory } from '@news/services/composer'
import { repairDraft } from '@news/services/composer/repair'
import { newLedger } from '@news/services/composer/ledger'
import { buildStoryInput } from '@news/utils/story-input'
import {
  authored,
  authorNewsArticle,
  claim,
  director,
  edit,
  env,
  loadMaterial,
  repo,
  reset,
  supported,
} from './gate-fakes'

beforeEach(() => {
  // A queued answer outlives `clearAllMocks`.
  edit.mockReset()
  reset()
  env.NEWS_AUTO_PUBLISH = 'false'
})

const NAMELESS =
  'The staff announced that the show will premiere on January 15, 2027, and thanked every viewer for waiting'
const told = 'Sousou no Frieren premieres on January 15, 2027'
const stored = () => repo.insertDraft.mock.calls[0][1]
const write = () => {
  authorNewsArticle.mockResolvedValue(
    authored([claim, director], { ...supported.output, headline: NAMELESS })
  )
  return composeStory(7)
}
const asked = () =>
  edit.mock.calls.flatMap(([problems]) =>
    problems.map((one: { reasons: string[] }) => one.reasons.join(' '))
  )
const answer = (sentence: string) => ({
  ok: true,
  output: { sentences: [sentence] },
  requests: 1,
  model: 'openai/gpt-oss-20b',
  usage: {},
})

const WHO = 'Keiichiro Saito is the director of the show.'

describe('a title written by a model', () => {
  it('is told to the editor, and its good rewrite kept', async () => {
    edit.mockResolvedValueOnce(answer(told))
    await write()

    expect(asked()[0]).toContain('name the work, "Sousou no Frieren"')
    expect(stored().title).toBe(told)
  })

  it('is the plain one of code when no rewrite passes', async () => {
    await write()

    const { title } = stored()
    expect(title).toContain('Sousou no Frieren')
    expect(title.length).toBeLessThanOrEqual(100)
  })

  it('keeps the standfirst when the plain title says the same', async () => {
    const standfirst = `${told}.`
    authorNewsArticle.mockResolvedValue(
      authored([claim, director], {
        ...supported.output,
        headline: NAMELESS,
        standfirst,
        body: [{ ...supported.output.body[0], text: WHO }],
      })
    )
    await composeStory(7)

    expect(stored().standfirst).toBe(standfirst)
  })

  it('stays when the reading of the page was not accepted', async () => {
    const wrong = { ...claim, value: '2027-02-20' }
    authorNewsArticle.mockResolvedValue(
      authored([wrong], { ...supported.output, headline: NAMELESS })
    )
    await composeStory(7)

    expect(stored().title).toBe(NAMELESS)
  })

  it('is not replaced by a repair that fails the check', async () => {
    const built = buildStoryInput(await loadMaterial())
    const draft = {
      title: told,
      standfirst: '',
      body: [],
      composedBy: 'model' as const,
      modelName: 'x/y',
      checkFlags: [],
    }
    edit.mockResolvedValue(
      answer('The new show has its premiere set for January 15, 2027')
    )

    const repaired = await repairDraft(
      draft,
      [{ quote: told }],
      [{ id: 'S1P1', text: 'Its premiere is set for January 15, 2027.' }],
      { ledger: newLedger(), story: built, names: ['Sousou no Frieren'] }
    )

    expect(repaired).toBeNull()
  })
})
