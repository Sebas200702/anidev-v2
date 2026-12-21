// @vitest-environment happy-dom
/**
 * @module domains/settings/__tests__/utils/settings-store
 */
import {
  isSameSetting,
  readSetting,
  writeSetting,
} from '@settings/utils/settings-store'
import { beforeEach, expect, it, vi } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'

beforeEach(() => installMemoryStorage())

it('stores a nested value without touching the rest', () => {
  localStorage.setItem('anidev:player:prefs', '{"volume":0.5}')
  writeSetting('player.video.resume', 'ask')
  expect(readSetting('player.video.resume')).toBe('ask')
  expect(readSetting('player.volume')).toBe(0.5)
})

it('ignores broken storage', () => {
  localStorage.setItem('anidev:settings', 'nope')
  expect(readSetting('site.display.textSize')).toBeUndefined()
})

it('tells the readers of the group on the same page', () => {
  const onStorage = vi.fn()
  window.addEventListener('storage', ({ key }) => onStorage(key))
  writeSetting('music.normalize', true)
  expect(onStorage).toHaveBeenCalledWith('anidev:player:music-prefs')
})

it('compares an object option only by its own keys', () => {
  const stored = { mode: 'fixed', height: 720 }
  expect(isSameSetting({ mode: 'fixed', height: 720 }, stored)).toBe(true)
  expect(isSameSetting({ mode: 'auto' }, stored)).toBe(false)
})
