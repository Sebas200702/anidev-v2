// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installEnumerableStorage } from '@settings/__tests__/support/enumerable-storage'
import { removeStored } from '@settings/utils/stored-keys'

beforeEach(() => {
  installEnumerableStorage()
})
afterEach(() => {
  localStorage.clear()
})

describe('removeStored', () => {
  it('removes only the matching keys', () => {
    localStorage.setItem('a:1', '1')
    localStorage.setItem('a:2', '2')
    localStorage.setItem('b:1', '3')
    removeStored((key) => key.startsWith('a:'))
    expect(localStorage.getItem('a:1')).toBeNull()
    expect(localStorage.getItem('a:2')).toBeNull()
    expect(localStorage.getItem('b:1')).toBe('3')
  })
})
