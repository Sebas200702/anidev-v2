/**
 * Unit tests for the click handling of the shared modal.
 *
 * @module shared/__tests__/components/modal-actions
 */
import { describe, expect, it } from 'vitest'
import { getModalAction } from '@components/modal/actions'

/** Minimal element: what `closest` finds for each selector. */
const el = (found: Record<string, unknown>, isDialog = false) => {
  const self = {
    isDialog,
    closest: (selector: string) => found[selector] ?? null,
  }
  return self as unknown as Element
}

describe('getModalAction', () => {
  it('opens the modal an opener names', () => {
    const opener = { dataset: { modalOpen: 'filters' } }
    expect(getModalAction(el({ '[data-modal-open]': opener }))).toEqual({
      type: 'open',
      id: 'filters',
    })
  })

  it('closes on a close button inside a modal', () => {
    const dialog = { id: 'filters' }
    const target = el({
      '[data-modal-close]': {},
      'dialog[data-modal]': dialog,
    })
    expect(getModalAction(target)).toEqual({ type: 'close', dialog })
  })

  it('closes on the backdrop: the dialog itself is the target', () => {
    const target = el({}, true)
    ;(target as unknown as { closest: (s: string) => unknown }).closest = (
      selector: string
    ) => (selector === 'dialog[data-modal]' ? target : null)
    expect(getModalAction(target)).toEqual({ type: 'close', dialog: target })
  })

  it('ignores clicks on the content', () => {
    const dialog = { id: 'filters' }
    expect(getModalAction(el({ 'dialog[data-modal]': dialog }))).toBeNull()
    expect(getModalAction(el({}))).toBeNull()
  })
})
