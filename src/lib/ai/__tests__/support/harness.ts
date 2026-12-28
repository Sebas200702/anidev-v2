/**
 * Shared setup of the AI specs: mocked env values and a clean fake world.
 */
import { PROVIDERS } from '@lib/ai/providers/entries'
import { behaviours, calls, modelCalls, prompts } from './fake-provider'
import { state, store } from './fake-redis'

export const env: Record<string, string | undefined> = {}

/** The engine specs script one text model of Groq, whose fake is shared. */
const SPARE = 'openai/gpt-oss-20b'
const dropSpare = () => {
  const groq = PROVIDERS.find(({ id }) => id === 'groq')
  const models = (groq?.models ?? []) as unknown as { id: string }[]
  const at = models.findIndex(({ id }) => id === SPARE)
  if (at >= 0) models.splice(at, 1)
}

export const configureAll = () =>
  Object.assign(env, {
    AI_GROQ_API_KEY: 'groq-key',
    AI_CLOUDFLARE_ACCOUNT_ID: 'account',
    AI_CLOUDFLARE_API_TOKEN: 'token',
    AI_OPENROUTER_API_KEY: 'router-key',
  })

export const resetWorld = () => {
  dropSpare()
  for (const key of Object.keys(env)) delete env[key]
  configureAll()
  behaviours.clear()
  calls.length = 0
  modelCalls.length = 0
  prompts.length = 0
  store.clear()
  state.isDown = false
}
