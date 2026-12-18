/**
 * @module domains/player/__tests__/utils/mini-policy
 */
import { DEFAULT_PREFS } from '@player/constants'
import type { LayerMode, MediaItem } from '@player/types'
import { createMiniPolicy } from '@player/utils/mini-policy'
import { expect, it } from 'vitest'

const item = (uid: string) => ({ uid, kind: 'music' }) as MediaItem
const run = (onLeave: 'stop' | 'sound', isEnabled = false) => {
  const policy = createMiniPolicy()
  return (uid: string, shown: LayerMode, isFloating = false) =>
    policy({
      wanted: 'mini',
      shown,
      current: item(uid),
      mini: { ...DEFAULT_PREFS.mini, isEnabled, onLeave },
      isFloating,
    })
}

it('changes nothing while it is on', () => {
  expect(run('stop', true)('a', 'docked').layerMode).toBe('mini')
})

it('stops what is left behind, and shows what starts from a card', () => {
  const apply = run('stop')
  expect(apply('a', 'docked')).toEqual({
    layerMode: 'hidden',
    shouldPause: true,
  })
  expect(apply('a', 'hidden').layerMode).toBe('hidden')
  expect(apply('b', 'hidden').layerMode).toBe('mini')
})

it('keeps the sound, also for the next one', () => {
  const apply = run('sound')
  expect(apply('a', 'docked')).toEqual({
    layerMode: 'hidden',
    shouldPause: false,
  })
  expect(apply('b', 'hidden').layerMode).toBe('hidden')
})

it('leaves the player in its page when it scrolls away', () => {
  expect(run('stop')('a', 'docked', true).layerMode).toBe('docked')
})
