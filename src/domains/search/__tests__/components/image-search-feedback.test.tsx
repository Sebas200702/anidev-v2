// @vitest-environment happy-dom
/**
 * What the image search says after a verdict or a pick.
 *
 * @module domains/search/__tests__/components/image-search-feedback
 */
import { ImageSearchFeedback } from '@search/components/search-bar/image-search/image-search-feedback'
import { useImagePick } from '@search/components/search-bar/image-search/use-image-pick'
import { lastToast } from '@settings/__tests__/support/feedback-mocks'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const m = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => m)

let host: HTMLElement
let root: Root
const press = async () => {
  await act(async () => host.querySelector('button')?.click())
}
const answer = (status: number) =>
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(new Response('', { status }))
  )

function Pick() {
  const { picked, pick } = useImagePick('t')
  return (
    <button type="button" onClick={() => pick(7)}>
      {picked === 7 ? 'Picked' : 'This one'}
    </button>
  )
}

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

it('thanks in a toast and keeps showing that it was given', async () => {
  answer(200)
  act(() => root.render(<ImageSearchFeedback token="t" />))
  await press()
  expect(lastToast(m)).toMatchObject({
    kind: 'success',
    title: 'Thanks for the feedback',
  })
  expect(host.textContent).toBe('Feedback sent.')
})

it('says why the feedback was not sent and lets it be sent again', async () => {
  answer(401)
  act(() => root.render(<ImageSearchFeedback token="t" />))
  await press()
  expect(lastToast(m)).toMatchObject({
    kind: 'error',
    title: 'Sign in to send feedback.',
  })
  expect(host.querySelectorAll('button:not(:disabled)')).toHaveLength(2)
})

it('thanks for a pick and marks it', async () => {
  answer(200)
  act(() => root.render(<Pick />))
  await press()
  expect(lastToast(m).title).toBe('Thanks for the feedback')
  expect(host.textContent).toBe('Picked')
})

it('says when a pick is not saved', async () => {
  answer(500)
  act(() => root.render(<Pick />))
  await press()
  expect(lastToast(m)).toMatchObject({
    kind: 'error',
    title: 'Could not send feedback. Please try again.',
  })
  expect(host.textContent).toBe('This one')
})
