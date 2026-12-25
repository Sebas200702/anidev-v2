// @vitest-environment happy-dom
/**
 * Toasts left for the next page load (S3).
 *
 * @module shared/__tests__/components/toaster/after-reload
 */
import {
  flushAfterReload,
  toastAfterReload,
} from '@components/toaster/after-reload'
import { afterEach, describe, expect, it, vi } from 'vitest'

afterEach(() => {
  sessionStorage.clear()
  vi.restoreAllMocks()
})

describe('toastAfterReload', () => {
  it('shows each stored toast once', () => {
    toastAfterReload({ kind: 'success', title: 'Imported', detail: '3' })
    toastAfterReload({ kind: 'info', title: 'Unlinked' })
    const show = vi.fn()
    flushAfterReload(show)
    flushAfterReload(show)
    expect(show.mock.calls.map(([input]) => input.title)).toEqual([
      'Imported',
      'Unlinked',
    ])
  })

  it('ignores a damaged entry', () => {
    sessionStorage.setItem('anidev:toast-after-reload', '[{"kind":"x"},1')
    const show = vi.fn()
    expect(() => flushAfterReload(show)).not.toThrow()
    sessionStorage.setItem(
      'anidev:toast-after-reload',
      '[{"kind":"x","title":"a"},{"kind":"info"},null]'
    )
    flushAfterReload(show)
    expect(show).not.toHaveBeenCalled()
  })

  it('tolerates storage that throws', () => {
    for (const method of ['getItem', 'setItem', 'removeItem'] as const) {
      vi.spyOn(sessionStorage, method).mockImplementation(() => {
        throw new Error('denied')
      })
    }
    expect(() => toastAfterReload({ kind: 'info', title: 'a' })).not.toThrow()
    expect(() => flushAfterReload(vi.fn())).not.toThrow()
  })
})
