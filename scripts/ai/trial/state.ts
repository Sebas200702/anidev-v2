/** Request budget of the trial, kept on disk so it holds across runs. */
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs'
import { writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export const PER_PROVIDER = Number(process.env.TRIAL_PER_PROVIDER ?? 6)
export const TOTAL = Number(process.env.TRIAL_TOTAL ?? 60)

export interface State {
  spent: Record<string, number>
  stopped: Record<string, string>
  blockedUntil: Record<string, number>
}

const dir = process.env.TRIAL_DIR ?? join(tmpdir(), 'anidev-ai-trial')
mkdirSync(dir, { recursive: true })
const stateFile = join(dir, 'state.json')

export const state: State = existsSync(stateFile)
  ? JSON.parse(readFileSync(stateFile, 'utf8'))
  : { spent: {}, stopped: {}, blockedUntil: {} }

export const save = () =>
  writeFileSync(stateFile, JSON.stringify(state, null, 2))

export const record = (row: Record<string, unknown>) => {
  appendFileSync(join(dir, 'results.jsonl'), `${JSON.stringify(row)}\n`)
  console.log(JSON.stringify(row))
}

export const totalSpent = () =>
  Object.values(state.spent).reduce((sum, n) => sum + n, 0)

/** Why no request may be sent to the provider, if any. */
export const refusalOf = (provider: string): string | undefined => {
  if (state.stopped[provider]) return `stopped: ${state.stopped[provider]}`
  if ((state.spent[provider] ?? 0) >= PER_PROVIDER) return 'provider budget'
  if (totalSpent() >= TOTAL) return 'total budget'
  if ((state.blockedUntil[provider] ?? 0) - Date.now() > 90_000) {
    return 'rate limited'
  }
}
