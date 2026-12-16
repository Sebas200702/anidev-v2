/**
 * The buffering ring matches the centered play button's footprint.
 *
 * @module domains/player/__tests__/components/loading-spinner
 */
import { LoadingSpinner } from '@player/components/MediaShell/LoadingSpinner'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

describe('LoadingSpinner', () => {
  const html = renderToStaticMarkup(<LoadingSpinner />)

  it('is 56px, 44px on narrow screens, and decorative', () => {
    expect(html).toContain('size-14')
    expect(html).toContain('max-sm:size-11')
    expect(html).toContain('aria-hidden="true"')
  })

  it('stops spinning under reduced motion', () => {
    expect(html).toContain('motion-reduce:animate-none')
  })
})
