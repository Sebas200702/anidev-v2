/**
 * Static-markup tests for the episode surfaces.
 *
 * @module domains/player/__tests__/components/episode-surfaces
 */
import { EpisodeDockBarView } from '@player/components/EpisodeDockBar'
import { LanguageMenuContent } from '@player/components/EpisodeDockBar/TicketMenus'
import { EpisodeOverlayView } from '@player/components/EpisodeOverlay'
import { episodeBarFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const noop = vi.fn()
const languages = episodeBarFixture.tickets.language

describe('EpisodeDockBarView', () => {
  const html = renderToStaticMarkup(
    <EpisodeDockBarView {...episodeBarFixture} />
  )

  it('shows the four tickets and the metadata line', () => {
    expect(html).toContain('SUB · ES')
    expect(html).toContain('720P')
    expect(html).toContain('Mejora')
    expect(html).toContain('1×')
    expect(html).toContain('Sousou no Frieren · E03')
    expect(html).toContain('Apertura · saltar a 01:36')
  })

  it('opens a MEJORA menu that reads No while the filters are off', () => {
    expect(html).toMatch(
      /aria-haspopup="menu"[^>]*>(?:(?!<\/button>).)*Mejora(?:(?!<\/button>).)*No/
    )
    expect(html).not.toContain('Disponible pronto')
  })

  it('never shows servers, providers or sources', () => {
    expect(html).not.toMatch(/servidor|fuente|provider/i)
  })
})

describe('LanguageMenuContent', () => {
  const props = {
    ...languages,
    onSelectLanguage: noop,
    onSelectSubtitle: noop,
    onSelectServer: noop,
  }

  it('lists the manual server only under Avanzado, and only with several', () => {
    const servers = [
      { id: '1.a.sub', name: 'Kiwi' },
      { id: '1.b.sub', name: 'Servidor 2' },
    ]
    const many = renderToStaticMarkup(
      <LanguageMenuContent
        {...props}
        servers={servers}
        activeServerId="1.a.sub"
      />
    )
    expect(many).toContain('Avanzado · Servidor')
    expect(many).toContain('Kiwi')
    const one = renderToStaticMarkup(
      <LanguageMenuContent {...props} servers={servers.slice(0, 1)} />
    )
    expect(one).not.toContain('Servidor')
  })

  it('offers the mode tabs when several kinds exist', () => {
    const html = renderToStaticMarkup(<LanguageMenuContent {...props} />)
    expect(html).toContain('SUB')
    expect(html).toContain('DUB')
  })
})

describe('EpisodeOverlayView', () => {
  it('shows the skip ticket, the restart ticket and the ask card', () => {
    const html = renderToStaticMarkup(
      <EpisodeOverlayView
        skip={{ segment: 'apertura', onSkip: noop }}
        restart={{ onRestart: noop }}
        resumeCard={{
          savedLabel: '04:02',
          seconds: 6,
          remaining: 1,
          onContinue: noop,
          onRestart: noop,
        }}
      />
    )
    expect(html).toContain('Omitir apertura')
    expect(html).toContain('Desde el inicio')
    expect(html).toContain('¿Retomar en 04:02?')
    expect(html).toContain('Continuar · 6 s')
  })

  it('shows the next-episode card with its countdown in the ticket', () => {
    const html = renderToStaticMarkup(
      <EpisodeOverlayView
        nextCard={{
          number: 4,
          title: 'La magia de matar',
          seconds: 8,
          remaining: 1,
          onPlay: noop,
          onCancel: noop,
        }}
      />
    )
    expect(html).toContain('Siguiente · Ep. 4')
    expect(html).toContain('Reproducir ya · 8 s')
    expect(html).toContain('Cancelar')
  })

  it('renders nothing but wrappers when there is nothing to offer', () => {
    expect(renderToStaticMarkup(<EpisodeOverlayView />)).not.toContain('button')
  })
})
