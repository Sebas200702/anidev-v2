/**
 * @module domains/settings/__tests__/components/shortcuts-script
 */
import { resolveShortcut } from '@player/engines/episode/shortcuts'
import { DEFAULT_CONTROLS } from '@player/default-extras'
import { assignKey } from '@settings/components/shortcuts-panel/script'
import { expect, it } from 'vitest'

const press = (key: string) => ({
  key,
  shiftKey: false,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  target: { closest: () => ({}) },
})

it('changes places with the action that had the key', () => {
  expect(assignKey({}, 'mute', 'f')).toEqual({ mute: 'f', fullscreen: 'm' })
})

it('makes the player use the chosen keys and jump', () => {
  const controls = {
    ...DEFAULT_CONTROLS,
    jumpSeconds: 30,
    keys: assignKey({}, 'mute', 'x'),
  }
  expect(resolveShortcut(press('x'), controls)).toEqual({ type: 'mute' })
  expect(resolveShortcut(press('m'), controls)).toBeUndefined()
  expect(resolveShortcut(press('l'), controls)).toEqual({
    type: 'seek-by',
    seconds: 30,
  })
  expect(
    resolveShortcut(press('x'), { ...controls, hasShortcuts: false })
  ).toBeUndefined()
})
