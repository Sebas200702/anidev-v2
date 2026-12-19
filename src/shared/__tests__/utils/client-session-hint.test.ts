// @vitest-environment happy-dom
import { clearCachedShell, loadClientShell } from '@utils/client-session'
import {
  hasSessionHintCookie,
  SESSION_HINT_COOKIE,
} from '@utils/client-session/storage'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  clearCachedShell()
  vi.unstubAllGlobals()
})

describe('loadClientShell after the session expired', () => {
  it('clears the signed-in hint when /api/user/me answers data: null', () => {
    clearCachedShell()
    // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store API is not Baseline in every target browser
    document.cookie = `${SESSION_HINT_COOKIE}=1; Path=/`
    expect(hasSessionHintCookie()).toBe(true)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ data: null }), {
          headers: { 'Content-Type': 'application/json' },
        })
      )
    )

    return loadClientShell({ force: true }).then((shell) => {
      expect(shell).toBeNull()
      expect(hasSessionHintCookie()).toBe(false)
    })
  })
})
