/**
 * In-memory stand-in for the Dragonfly commands the AI module uses. The Lua
 * scripts are mirrored here by identity; the real ones are covered by the
 * integration spec.
 */
import { COOLDOWN_SCRIPT } from '@lib/ai/cooldown/scripts'
import { ADJUST_SCRIPT, RESERVE_SCRIPT } from '@lib/ai/quota/scripts'

export const store = new Map<string, { value: number; expiresAt: number }>()
export const state = { isDown: false }

const read = (key: string) => {
  const entry = store.get(key)
  if (entry && entry.expiresAt <= Date.now()) store.delete(key)
  return store.get(key)
}

const assertUp = () => {
  if (state.isDown) throw new Error('Stream is not writeable')
}

const reserve = (keys: string[], args: number[]) => {
  const fits = keys.every(
    (key, i) => (read(key)?.value ?? 0) + args[i * 3] <= args[i * 3 + 1]
  )
  if (!fits) return 0
  keys.forEach((key, i) => {
    const value = (read(key)?.value ?? 0) + args[i * 3]
    store.set(key, { value, expiresAt: Date.now() + args[i * 3 + 2] * 1000 })
  })
  return 1
}

const adjust = ([done, ...keys]: string[], args: number[]) => {
  if (read(done)) return 0
  store.set(done, { value: 1, expiresAt: Date.now() + 3_600_000 })
  keys.forEach((key, i) => {
    const entry = read(key)
    if (entry) entry.value = Math.max(0, entry.value + args[i])
  })
  return 1
}

const cool = ([key]: string[], [ms]: number[]) => {
  if ((read(key)?.expiresAt ?? 0) < Date.now() + ms) {
    store.set(key, { value: 1, expiresAt: Date.now() + ms })
  }
  return 1
}

const scripts = new Map([
  [RESERVE_SCRIPT, reserve],
  [ADJUST_SCRIPT, adjust],
  [COOLDOWN_SCRIPT, cool],
])

export const redis = {
  eval: async (script: string, count: number, ...rest: (string | number)[]) => {
    assertUp()
    const keys = rest.slice(0, count).map(String)
    return scripts.get(script)?.(keys, rest.slice(count).map(Number))
  },
  mget: async (...keys: string[]) => {
    assertUp()
    return keys.map((key) => read(key)?.value.toString() ?? null)
  },
  pttl: async (key: string) => {
    assertUp()
    const entry = read(key)
    return entry ? entry.expiresAt - Date.now() : -2
  },
}
