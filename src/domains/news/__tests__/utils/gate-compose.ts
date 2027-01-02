/** One story through the composer, written with the text of a spec. */
import {
  authored,
  authorNewsArticle,
  claim,
  director,
  page,
  readSourcePages,
  repo,
  state,
  summed,
} from '@news/__tests__/services/gate-fakes'
import { composeStory } from '@news/services/composer'

export const told = 'Sousou no Frieren premieres on January 15, 2027'
export const who = 'Keiichiro Saito is its director.'
export const calm = 'The story follows a quiet journey. The pace is slow.'
/** The page tells the calm sentences too: nothing is taken on trust. */
export const CALM_PAGE = 'It is a quiet journey, a story told at a slow pace.'
interface Given {
  paragraphs?: string[]
  claims?: Parameters<typeof authored>[0]
  headline?: string
  standfirst?: string
  body: string
}
export const compose = async ({
  paragraphs = page.paragraphs,
  claims = [claim, director],
  headline = told,
  standfirst = summed,
  body,
}: Given) => {
  readSourcePages.mockResolvedValue({
    pages: [{ ...page, paragraphs: [...paragraphs, CALM_PAGE] }],
    isSuspicious: false,
  })
  const places = paragraphs.slice(1).map((_, at) => `S1P${at + 2}`)
  const parts = [{ subheading: null, text: body, factIds: [] }]
  authorNewsArticle.mockResolvedValue(
    authored(claims, { headline, standfirst, body: parts }, places)
  )
  const result = await composeStory(7)
  const stored = repo.insertDraft.mock.calls[0]?.[1]
  return {
    result,
    isPublished: 'isPublished' in result && result.isPublished,
    text: JSON.stringify([stored?.title, stored?.standfirst, stored?.body]),
    codes: state.decided.map(({ code }) => code),
    composedBy: stored?.composedBy,
  }
}
