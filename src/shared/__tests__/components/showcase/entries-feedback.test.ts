/**
 * The confirmation can be seen with several middle actions (S2).
 *
 * @module shared/__tests__/components/showcase/entries-feedback
 */
import { feedbackShowcaseEntries } from '@components/showcase/entries-feedback'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@components/confirm/confirm-preview.astro', () => ({ default: {} }))
vi.mock('@components/toaster/toast-preview.astro', () => ({ default: {} }))

describe('confirm showcase', () => {
  it('has a preset with several middle actions', () => {
    const confirm = feedbackShowcaseEntries.find(
      ({ slug }) => slug === 'confirm'
    )
    const counts = confirm?.presets?.map(
      ({ values }) =>
        String(values.alternativeLabel ?? '')
          .split('|')
          .filter(Boolean).length
    )
    expect(Math.max(...(counts ?? []))).toBeGreaterThan(1)
  })
})
