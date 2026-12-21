/**
 * @module domains/settings/__tests__/components/shortcuts-script
 */
import { resolveShortcut } from '@player/engines/episode/shortcuts'
import { DEFAULT_CONTROLS } from '@player/default-extras'
import {
  PANEL_DEFAULT_KEYS,
  ROWS,
} from '@settings/components/shortcuts-panel/rows'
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

it('lists the rows of the mockup, with no "Previous" row', () => {
  expect(ROWS.map(([, label]) => label)).toEqual([
    'Play or pause',
    'Jump back',
    'Jump forward',
    'Next episode',
    'Skip opening or ending',
    'Subtitles',
    'Mute',
    'Full screen',
    'Picture in picture',
    'Slower',
    'Faster',
    'Search AniDev',
  ])
  expect(ROWS.map(([action]) => action)).not.toContain('previous')
})

it('opens the search with "/" until another key is chosen', () => {
  expect(PANEL_DEFAULT_KEYS.search).toBe('/')
})

it('changes places with the search key like any other action', () => {
  expect(assignKey({}, 'search', 'm')).toEqual({ search: 'm', mute: '/' })
  expect(assignKey({}, 'mute', '/')).toEqual({ mute: '/', search: 'm' })
})
