// @vitest-environment happy-dom
/**
 * Tests for the on-screen Google Cast log.
 *
 * @module domains/player/__tests__/cast/debug-log
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { castLog, isCastDebugOn } from '@player/cast/backends/debug-log'

const visit = (search: string) => {
  window.history.replaceState(null, '', `/anime/1/episode/1${search}`)
}

describe('cast debug log', () => {
  afterEach(() => {
    window.localStorage.clear()
    document.getElementById('cast-debug-log')?.remove()
    visit('')
    vi.restoreAllMocks()
  })

  it('stays off and draws nothing by default', () => {
    castLog('load', { url: '/x' })
    expect(isCastDebugOn()).toBe(false)
    expect(document.getElementById('cast-debug-log')).toBeNull()
  })

  it('turns on with ?castdebug=1, remembers it and draws each line', () => {
    visit('?castdebug=1')
    castLog('receiver', { type: 'LOAD_FAILED', detailedErrorCode: 104 })
    visit('')
    castLog('idle', 'ERROR')
    const text = document.getElementById('cast-debug-log')?.textContent ?? ''
    expect(text).toContain('"detailedErrorCode":104')
    expect(text).toContain('idle ERROR')
  })

  it('turns off with ?castdebug=0', () => {
    visit('?castdebug=1')
    expect(isCastDebugOn()).toBe(true)
    visit('?castdebug=0')
    expect(isCastDebugOn()).toBe(false)
  })
})
