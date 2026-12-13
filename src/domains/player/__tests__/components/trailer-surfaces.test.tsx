/**
 * Static-markup tests for the trailer surfaces.
 *
 * @module domains/player/__tests__/components/trailer-surfaces
 */
import { TrailerDockBarView } from '@player/components/TrailerDockBar'
import { TrailerFullscreenBarView } from '@player/components/TrailerFullscreenBar'
import { TrailerLinkPanelView } from '@player/components/TrailerLinkPanel'
import { TrailerStageView } from '@player/components/TrailerStage'
import { getTrailerLinkFeedback } from '@player/utils/trailer-item'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const noop = vi.fn()

describe('TrailerDockBarView', () => {
  const base = {
    title: 'Tráiler oficial',
    subtitle: 'Frieren',
    status: 'paused' as const,
    position: 48,
    duration: 90,
    positionLabel: '00:48',
    durationLabel: '01:30',
    queueCount: 2,
    isMuted: false,
    rate: 1,
    rates: [1, 2],
    youtubeUrl: 'https://www.youtube.com/watch?v=tR8YH0G67Rk',
    onToggle: noop,
    onSeek: noop,
    onPrevious: noop,
    onNext: noop,
    onToggleMute: noop,
    onQueue: noop,
    onSetRate: noop,
    onSetCaptions: noop,
  }

  it('offers speed, an informational quality chip and the way out', () => {
    const html = renderToStaticMarkup(
      <TrailerDockBarView {...base} qualityHeight={720} />
    )
    expect(html).toContain('YouTube · 720p')
    expect(html).toContain('Abrir en YouTube')
    expect(html).toContain('href="https://www.youtube.com/watch?v=tR8YH0G67Rk"')
    expect(html).toContain('Vel')
    expect(html).not.toMatch(/aria-label="Calidad"/)
  })

  it('disables subtitles with a reason when YouTube offers none', () => {
    const html = renderToStaticMarkup(<TrailerDockBarView {...base} />)
    expect(html).toContain('Subs · n/d')
    expect(html).toContain('aria-disabled="true"')
    expect(html).toContain('Este vídeo no ofrece subtítulos')
  })

  it('keeps the tickets reachable on small screens through "Más"', () => {
    const html = renderToStaticMarkup(<TrailerDockBarView {...base} />)
    expect(html).toContain('Más')
    expect(html).toContain('aria-haspopup="menu"')
    expect(html).toContain('max-sm:hidden')
  })

  it('shows the fullscreen button last only when it can be used', () => {
    expect(
      renderToStaticMarkup(<TrailerDockBarView {...base} />)
    ).not.toContain('Pantalla completa')
    const html = renderToStaticMarkup(
      <TrailerDockBarView {...base} onFullscreen={noop} />
    )
    expect(html).toContain('aria-label="Pantalla completa"')
    expect(html.lastIndexOf('Pantalla completa')).toBeGreaterThan(
      html.lastIndexOf('Cola, 2')
    )
  })
})

describe('TrailerFullscreenBarView', () => {
  const props = {
    status: 'playing' as const,
    position: 10,
    duration: 90,
    positionLabel: '00:10',
    durationLabel: '01:30',
    isMuted: false,
    youtubeUrl: 'https://www.youtube.com/watch?v=tR8YH0G67Rk&t=10s',
    isHidden: false,
    onToggle: noop,
    onSeek: noop,
    onToggleMute: noop,
    onFullscreen: noop,
  }

  it('offers pause, mute, the way out to YouTube and leaving fullscreen', () => {
    const html = renderToStaticMarkup(<TrailerFullscreenBarView {...props} />)
    expect(html).toContain('aria-label="Pausar"')
    expect(html).toContain('aria-label="Silenciar"')
    expect(html).toContain('aria-label="Abrir en YouTube"')
    expect(html).toContain('aria-label="Salir de pantalla completa"')
  })

  it('fades out while the viewer is idle', () => {
    const html = renderToStaticMarkup(
      <TrailerFullscreenBarView {...props} isHidden />
    )
    expect(html).toContain('data-hidden="true"')
  })
})

describe('TrailerStageView', () => {
  const base = {
    posterUrl: '/media/anime/1/banner.jpg',
    youtubeUrl: 'https://www.youtube.com/watch?v=tR8YH0G67Rk',
    hasNext: true,
    onPlay: noop,
    onRestart: noop,
    onNext: noop,
  }

  it('shows our poster under a play button before the first play', () => {
    const html = renderToStaticMarkup(
      <TrailerStageView {...base} state="play" />
    )
    expect(html).toContain('src="/media/anime/1/banner.jpg"')
    expect(html).toContain('aria-label="Reproducir tráiler"')
    expect(html).not.toContain('ytimg')
  })

  it('keeps the poster behind a scrim with the way out on error', () => {
    const html = renderToStaticMarkup(
      <TrailerStageView {...base} state="error" />
    )
    expect(html).toContain('Este vídeo no se puede reproducir aquí')
    expect(html).toContain('Abrir en YouTube')
    expect(html).toContain('Saltar al siguiente')
    expect(html).toContain('src="/media/anime/1/banner.jpg"')
  })

  it('offers replay and the next item at the end', () => {
    const html = renderToStaticMarkup(
      <TrailerStageView {...base} state="ended" />
    )
    expect(html).toContain('Fin del tráiler')
    expect(html).toContain('Ver otra vez')
    expect(html).toContain('Siguiente en la cola')
  })
})

describe('TrailerLinkPanelView', () => {
  const render = (value: string) =>
    renderToStaticMarkup(
      <TrailerLinkPanelView
        value={value}
        feedback={getTrailerLinkFeedback(value)}
        onChange={noop}
        onPlayNow={noop}
        onEnqueue={noop}
      />
    )

  it('disables the actions until the link is a YouTube video', () => {
    expect(render('')).toContain('disabled=""')
    expect(render('https://vimeo.com/1')).toContain(
      'No parece un enlace de YouTube.'
    )
  })

  it('reads the id and start time of a valid link', () => {
    const html = render('https://youtu.be/tR8YH0G67Rk?t=15')
    expect(html).toContain('ID tR8YH0G67Rk')
    expect(html).toContain('Empezar en 00:15')
    expect(html).not.toContain('disabled=""')
  })
})
