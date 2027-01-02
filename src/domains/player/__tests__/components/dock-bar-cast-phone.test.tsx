import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EpisodeDockBarView } from '@player/components/EpisodeDockBar/EpisodeDockBarView'
import { episodeBarFixture } from '@player/fixtures/episode'

describe('dock bar on a phone', () => {
  it('keeps the cast button in an upright screen', () => {
    const html = renderToStaticMarkup(
      <EpisodeDockBarView
        {...episodeBarFixture}
        cast={<button data-cast-probe />}
      />
    )
    const host = html.slice(0, html.indexOf('data-cast-probe'))
    const wrapper = host.slice(host.lastIndexOf('<span'))

    expect(html).toContain('data-cast-probe')
    expect(wrapper).not.toContain('max-sm:hidden')
  })
})
