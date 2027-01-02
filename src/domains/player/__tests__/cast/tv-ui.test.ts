/**
 * Tests for the stored TV screen settings.
 *
 * @module domains/player/__tests__/cast/tv-ui
 */
import { createTvUiStore, TV_UI_STORAGE_KEY } from '@player/cast/tv-ui'
import { describe, expect, it } from 'vitest'

const storageWith = (raw?: string) => {
  const data = new Map<string, string>()
  if (raw !== undefined) data.set(TV_UI_STORAGE_KEY, raw)
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } as unknown as Storage
}

describe('createTvUiStore', () => {
  it('starts without the clock and follows the accent of the app', () => {
    const state = createTvUiStore(() => storageWith()).getState()

    expect(state.clock).toBe(false)
    expect(state.episodeTitle).toBe(true)
    expect(state.accent).toBe(undefined)
  })

  it('remembers what was chosen, and the way back to the theme', () => {
    const storage = storageWith()
    createTvUiStore(() => storage).setState({ clock: true, accent: '#ff7eb6' })
    const again = createTvUiStore(() => storage)

    expect(again.getState()).toMatchObject({ clock: true, accent: '#ff7eb6' })
    again.setState({ accent: undefined })
    expect(createTvUiStore(() => storage).getState().accent).toBe(undefined)
  })

  it('falls back on broken or blocked storage', () => {
    const blocked = () => {
      throw new Error('blocked')
    }

    expect(
      createTvUiStore(() => storageWith('{"clock":3}')).getState().clock
    ).toBe(false)
    expect(createTvUiStore(() => storageWith('nope')).getState().clock).toBe(
      false
    )
    expect(createTvUiStore(blocked).getState().clock).toBe(false)
  })
})
