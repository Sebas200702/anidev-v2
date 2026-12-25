// @vitest-environment happy-dom
/**
 * The one confirmation of the app (S2).
 *
 * @module shared/__tests__/components/confirm/confirm-action
 */
import { confirmAction } from '@components/confirm'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { stubTopLayer } from '@shared/__tests__/components/toaster/support'
import { markup } from './support'

const byId = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T
const part = <T extends HTMLElement = HTMLButtonElement>(name: string) =>
  document.querySelector<T>(`[data-confirm-${name}]`) as T
const dialog = () => part<HTMLDialogElement>('dialog')
const press = (target: Element) => {
  target.dispatchEvent(new Event('pointerdown', { bubbles: true }))
  ;(target as HTMLElement).click()
}
const visibleAnchor = () => {
  const anchor = byId<HTMLButtonElement>('anchor')
  anchor.getBoundingClientRect = () =>
    ({
      left: 500,
      top: 100,
      width: 90,
      height: 40,
      right: 590,
      bottom: 140,
    }) as DOMRect
  return anchor
}
const phone = (matches: boolean) => {
  window.matchMedia = vi.fn(() => ({ matches })) as never
}

beforeAll(() => stubTopLayer())
beforeEach(() => {
  document.body.innerHTML = markup
  phone(false)
})

const ask = (extra: Partial<Parameters<typeof confirmAction>[0]> = {}) =>
  confirmAction({ title: 'Remove?', confirmLabel: 'Remove', ...extra })

describe('content', () => {
  it('fills the text, tone and labels, described for readers', async () => {
    const answer = ask({ body: '<i>Kept</i>' })
    expect(part<HTMLElement>('title').textContent).toBe('Remove?')
    expect(part<HTMLElement>('body').textContent).toBe('<i>Kept</i>')
    expect(part('cancel').textContent).toBe('Cancel')
    expect(part('accept').textContent).toBe('Remove')
    expect(part('accept').className).toContain('button-destructive')
    expect(document.querySelector('[data-confirm-alternative]')).toBeNull()
    expect(dialog().getAttribute('aria-labelledby')).toBe('confirm-title')
    expect(dialog().getAttribute('aria-describedby')).toBe('confirm-body')
    part('cancel').click()
    await answer
  })

  it('uses the brand button for the default tone and drops no body', async () => {
    const answer = ask({ tone: 'default', cancelLabel: 'Keep it' })
    expect(part('accept').className).toContain('button-primary')
    expect(part('accept').className).not.toContain('button-destructive')
    expect(part('cancel').textContent).toBe('Keep it')
    expect(part<HTMLElement>('body').hidden).toBe(true)
    expect(dialog().hasAttribute('aria-describedby')).toBe(false)
    part('cancel').click()
    await answer
  })
})

describe('answers', () => {
  it('resolves confirm, and closes', async () => {
    const answer = ask()
    part('accept').click()
    await expect(answer).resolves.toBe('confirm')
    expect(dialog().open).toBe(false)
  })

  it('resolves the middle action with its id', async () => {
    const answer = ask({ alternatives: [{ id: 'keep', label: 'Keep queue' }] })
    expect(part('alternative').textContent).toBe('Keep queue')
    part('alternative').click()
    await expect(answer).resolves.toBe('keep')
  })

  it.each([
    ['cancel', () => part('cancel').click()],
    ['Escape', () => dialog().dispatchEvent(new Event('cancel'))],
    ['a native close', () => dialog().close()],
    ['a press outside', () => press(dialog())],
    [
      'a page swap',
      () => document.dispatchEvent(new Event('astro:before-swap')),
    ],
  ])('is cancelled by %s', async (_name, act) => {
    const answer = ask()
    act()
    await expect(answer).resolves.toBeNull()
    expect(dialog().open).toBe(false)
  })

  it('keeps the question when the press is inside', async () => {
    const answer = ask()
    press(part<HTMLElement>('title'))
    expect(dialog().open).toBe(true)
    part('accept').click()
    await expect(answer).resolves.toBe('confirm')
  })

  it('cancels the previous question when a new one arrives', async () => {
    const first = ask()
    const second = ask({ title: 'Other?' })
    await expect(first).resolves.toBeNull()
    expect(dialog().open).toBe(true)
    part('accept').click()
    await expect(second).resolves.toBe('confirm')
  })

  it('resolves null when the shell has no dialog', async () => {
    document.body.innerHTML = ''
    await expect(ask()).resolves.toBeNull()
  })
})

describe('focus and placement', () => {
  it('starts on cancel and returns to the anchor', async () => {
    const anchor = visibleAnchor()
    const answer = ask({ anchor })
    expect(document.activeElement).toBe(part('cancel'))
    part('accept').click()
    await answer
    expect(document.activeElement).toBe(anchor)
  })

  it('anchors on desktop', async () => {
    const answer = ask({ anchor: visibleAnchor() })
    expect(dialog().dataset.layout).toBe('anchored')
    expect(dialog().dataset.side).toBe('below')
    expect(dialog().style.top).toBe('152px')
    part('cancel').click()
    await answer
  })

  it.each([
    ['without an anchor', () => undefined],
    ['with a sizeless anchor', () => byId('anchor')],
    [
      'with a disconnected anchor',
      () => {
        const anchor = visibleAnchor()
        anchor.remove()
        return anchor
      },
    ],
  ])('is a centered box %s', async (_name, anchor) => {
    const answer = ask({ anchor: anchor() })
    expect(dialog().dataset.layout).toBe('center')
    expect(dialog().style.top).toBe('')
    part('cancel').click()
    await answer
  })

  it('is a bottom sheet on phones', async () => {
    phone(true)
    const answer = ask({ anchor: visibleAnchor() })
    expect(dialog().dataset.layout).toBe('sheet')
    part('cancel').click()
    await answer
  })

  it('places again on resize', async () => {
    const anchor = visibleAnchor()
    const answer = ask({ anchor })
    anchor.remove()
    window.dispatchEvent(new Event('resize'))
    expect(dialog().dataset.layout).toBe('center')
    expect(dialog().style.top).toBe('')
    part('cancel').click()
    await answer
  })
})

describe('several other ways', () => {
  const alternatives = [
    { id: 'b', label: 'Second' },
    { id: 'c', label: 'Third' },
  ]
  const buttons = () => [
    ...document.querySelectorAll<HTMLButtonElement>(
      '[data-confirm-alternatives] button'
    ),
  ]

  it('draws them in order and resolves with the pressed id', async () => {
    const answer = ask({ alternatives })
    expect(buttons().map((b) => b.textContent)).toEqual(['Second', 'Third'])
    expect(dialog().hasAttribute('data-many')).toBe(true)
    buttons()[1]?.click()
    await expect(answer).resolves.toBe('c')
  })

  it('forgets the buttons of the question before', async () => {
    const first = ask({ alternatives })
    const second = ask()
    expect(buttons()).toEqual([])
    expect(dialog().hasAttribute('data-many')).toBe(false)
    part('accept').click()
    await expect(first).resolves.toBeNull()
    await second
  })
})
