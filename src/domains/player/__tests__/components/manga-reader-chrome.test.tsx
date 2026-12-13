/**
 * Tests for the manga reader chrome: fullscreen bars, hidden-chrome rail,
 * empty chapter and the thumbnail tray variants (mockup FIG. 09-15, 24, 37).
 *
 * @module domains/player/__tests__/components/manga-reader-chrome
 */
import { EmptyChapter } from '@player/components/MangaReader/EmptyChapter'
import { ImmersiveBottomBar } from '@player/components/MangaReader/ImmersiveBottomBar'
import { ImmersiveTopBar } from '@player/components/MangaReader/ImmersiveTopBar'
import { ProgressRail } from '@player/components/MangaReader/ProgressRail'
import { ThumbnailTray } from '@player/components/MangaReader/ThumbnailTray'
import { mangaPagesFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

const noop = vi.fn()

const bottom = (direction: 'rtl' | 'ltr' | 'vertical') =>
  renderToStaticMarkup(
    <ImmersiveBottomBar
      position={6}
      total={48}
      counter="07 / 48"
      direction={direction}
      fitLabel="Height"
      isTrayOpen={false}
      isFitOpen={false}
      tray={null}
      fitMenu={null}
      onSeek={noop}
      onNext={noop}
      onPrevious={noop}
      onTray={noop}
      onFit={noop}
    />
  )

describe('ImmersiveTopBar', () => {
  const html = renderToStaticMarkup(
    <ImmersiveTopBar
      title="Sousou no Frieren"
      chapterLabel="Ch. 118"
      language="es"
      isLanguageOpen={false}
      isReadingOpen={false}
      isSettingsOpen
      languageMenu={null}
      readingMenu={null}
      onExit={noop}
      onLanguage={noop}
      onReading={noop}
      onSettings={noop}
      onQueue={noop}
    />
  )

  it('shows back, title, chapter, language and the four icon buttons', () => {
    expect(html).toContain('Sousou no Frieren')
    expect(html).toContain('Ch. 118')
    expect(html).toContain('>ES<')
    for (const label of ['Reading', 'Reading settings', 'Queue', 'Fullscreen'])
      expect(html).toContain(`aria-label="${label}"`)
  })

  it('marks the open settings button pressed', () => {
    expect(html).toMatch(/aria-label="Reading settings" aria-pressed="true"/)
  })
})

describe('ImmersiveBottomBar', () => {
  it('flips the arrows in RTL: the left button turns forward', () => {
    const html = bottom('rtl')
    expect(html.indexOf('Next page')).toBeLessThan(
      html.indexOf('Previous page')
    )
    expect(html).toContain('>rtl<')
  })

  it('keeps previous first in LTR and names the vertical cue', () => {
    const ltr = bottom('ltr')
    expect(ltr.indexOf('Previous page')).toBeLessThan(ltr.indexOf('Next page'))
    expect(ltr).toContain('ltr')
    expect(bottom('vertical')).toContain('Vert')
  })

  it('renders the counter and the page slider', () => {
    const html = bottom('rtl')
    expect(html).toContain('07')
    expect(html).toContain('aria-valuenow="7"')
    expect(html).toContain('Fit')
  })
})

describe('ProgressRail', () => {
  it('draws a bottom hairline for paged reading, anchored by direction', () => {
    const html = renderToStaticMarkup(
      <ProgressRail
        position={6}
        total={48}
        direction="rtl"
        isContinuous={false}
      />
    )
    expect(html).toContain('data-manga-rail')
    expect(html).toContain('dir="rtl"')
    expect(html).toContain('width:14.58')
  })

  it('draws the edge rail and page chip for continuous vertical', () => {
    const html = renderToStaticMarkup(
      <ProgressRail position={3} total={38} direction="vertical" isContinuous />
    )
    expect(html).toContain('Page 4 / 38')
    expect(html).toContain('height:10.5')
  })
})

describe('EmptyChapter', () => {
  it('says it quietly and offers the neighbouring chapters', () => {
    const html = renderToStaticMarkup(
      <EmptyChapter
        hasPrevious
        hasNext={false}
        onPrevious={noop}
        onNext={noop}
      />
    )
    expect(html).toContain('isn&#x27;t available right now.')
    expect(html).toContain('Prev. ch.')
    expect(html).toMatch(/disabled=""[^>]*>Next ch\./)
  })
})

describe('ThumbnailTray', () => {
  const tray = (isInline: boolean) =>
    renderToStaticMarkup(
      <ThumbnailTray
        isInline={isInline}
        pages={mangaPagesFixture}
        position={1}
        direction="rtl"
        onSeek={noop}
      />
    )

  it('floats over the reader by default and pads the numbers to two digits', () => {
    const html = tray(false)
    expect(html).toContain('absolute inset-x-0 bottom-0')
    expect(html).toContain('>02<')
  })

  it('lays out inside its parent when inline', () => {
    expect(tray(true)).not.toContain('absolute inset-x-0 bottom-0')
  })
})
