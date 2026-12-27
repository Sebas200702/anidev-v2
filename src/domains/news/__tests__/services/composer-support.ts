/** Fake answers and rows of the composer specs. */
import { AiError } from '@lib/ai/errors'
import { material } from '@news/__tests__/utils/story-material'

export const answer = {
  ok: true,
  provider: 'gemini',
  model: 'flash',
  output: {
    headline: 'Frieren returns',
    standfirst: 'A date is set.',
    body: [{ subheading: null, text: 'It returns.', factIds: ['f1'] }],
  },
}
export const failure = (code: 'no-quota' | 'no-provider') => ({
  ok: false,
  error: new AiError(code),
})
export const story = (article: object | null = null, over: object = {}) => ({
  id: 7,
  type: 'announcement' as const,
  shown: 'f',
  facts: 'f',
  signals: material().signals,
  links: [],
  article,
  ...over,
})
export const draftRow = (over = {}) => ({
  id: 3,
  status: 'draft',
  composedBy: 'model',
  approvedAt: null,
  updatedAt: 't1',
  ...over,
})
