/**
 * Who does each job of an article written from its pages. The pages
 * are public articles, so any provider may get them; user data never is there.
 * Every list spreads the work over several free quotas.
 *
 * @module domains/ai/agents/news-reader/news-models
 */
import { PROVIDERS } from '@lib/ai/providers/entries'

const GPT = 'openai/gpt-oss-120b'
const CF_GPT = '@cf/openai/gpt-oss-120b'
const MISTRAL = '@cf/mistralai/mistral-small-3.1-24b-instruct'
const GEMINI = 'gemini-3.5-flash-lite'

/** Equals take turns to go first; the reserve waits, in its order. */
interface Pool {
  equals: readonly string[]
  reserve: readonly string[]
}

export type NewsRole = 'author' | 'editor' | 'reader'

export const NEWS_MODELS: Record<NewsRole, Pool> = {
  // The weaker two write only when both others are spent.
  author: { equals: [GPT, CF_GPT], reserve: [MISTRAL, GEMINI] },
  editor: { equals: ['openai/gpt-oss-20b', GPT], reserve: [] },
  // Five families: whoever writes, two stay without Cloudflare too.
  reader: {
    equals: [
      GEMINI,
      MISTRAL,
      'glm-4.7-flash',
      'command-a-plus-05-2026',
      'google/gemma-4-31b-it:free',
      // No live call confirmed it yet: an answer it garbles is none.
      '@cf/qwen/qwen3-30b-a3b-fp8',
    ],
    reserve: ['google/gemma-4-31b-it'],
  },
}

/** @returns The pool from its `turn`th member on, then the first ones */
export const rotate = (pool: readonly string[], turn: number): string[] => {
  const at = pool.length ? turn % pool.length : 0
  return [...pool.slice(at), ...pool.slice(0, at)]
}

/**
 * The second reader is the next in the pool after the first, so both quotas
 * move on with every article and one counter is enough.
 */
export const turnAfter = (
  role: NewsRole,
  model: string,
  without: readonly string[]
): number => {
  const { equals } = NEWS_MODELS[role]
  return equals
    .slice(0, equals.indexOf(model) + 1)
    .filter((id) => !without.includes(id)).length
}

/**
 * NVIDIA bans personal data and news names people, nobody knows the model
 * behind Kilo, and OVHcloud takes 1,000 characters. Cohere is for evaluation:
 * the owner takes this site, which earns nothing, as that.
 */
const BANNED_PROVIDERS = ['nvidia', 'kilo', 'ovhcloud']

/**
 * Of the day and month limits, every provider of an agent alike: image search
 * asks Gemini first and stops at 0.6, so news stops before it.
 */
export const WRITING_SHARE = 0.5
export const CHECKING_SHARE = 0.4

/**
 * Who may do the job on this turn, best first, and nobody else.
 *
 * @param without - Models of a family that had its hand in the article
 */
export const modelsOf = (
  role: NewsRole,
  turn: number,
  without: readonly string[] = []
) => {
  const { equals, reserve } = NEWS_MODELS[role]
  // Left out before turning: those who stay share the turns evenly.
  const isFree = (id: string) => !without.includes(id)
  const prefer = [...rotate(equals.filter(isFree), turn), ...reserve].filter(
    isFree
  )
  const others = PROVIDERS.flatMap(({ models }) => models)
    .map(({ id }) => id)
    .filter((id) => !prefer.includes(id))
  return { prefer, exclude: [...BANNED_PROVIDERS, ...new Set(others)] }
}
