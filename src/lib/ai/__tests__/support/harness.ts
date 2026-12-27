/**
 * Shared setup of the AI specs: mocked env values and a clean fake world.
 */
import { behaviours, calls, modelCalls, prompts } from './fake-provider'
import { state, store } from './fake-redis'

export const env: Record<string, string | undefined> = {}

export const configureAll = () =>
  Object.assign(env, {
    AI_GROQ_API_KEY: 'groq-key',
    AI_CLOUDFLARE_ACCOUNT_ID: 'account',
    AI_CLOUDFLARE_API_TOKEN: 'token',
    AI_OPENROUTER_API_KEY: 'router-key',
  })

export const resetWorld = () => {
  for (const key of Object.keys(env)) delete env[key]
  configureAll()
  behaviours.clear()
  calls.length = 0
  modelCalls.length = 0
  prompts.length = 0
  store.clear()
  state.isDown = false
}
