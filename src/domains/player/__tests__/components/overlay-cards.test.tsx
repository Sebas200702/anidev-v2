/**
 * The cards over the video and the reader: artwork, order and countdown line
 * (board `Cards-final-3`).
 *
 * @module domains/player/__tests__/components/overlay-cards
 */
import { NextEpisodeCard } from '@player/components/EpisodeOverlay/Cards'
import { ResumeCard } from '@player/components/EpisodeOverlay/ResumeCard'
import { ChapterEndCard } from '@player/components/MangaReader/ChapterEndCard'
import { QueueRow } from '@player/components/QueueColumn/QueueRow'
import { NextSeasonCard } from '@player/components/QueueEndNotice'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

const noop = () => {}
const resume = {
  savedLabel: '12:41',
  seconds: 8,
  remaining: 0.5,
  onContinue: noop,
  onRestart: noop,
}
const count = { seconds: 8, remaining: 0.6, onPlay: noop, onCancel: noop }

describe('cards over the video', () => {
  it('ResumeCard shows the thumbnail and the episode it resumes', () => {
    const html = renderToStaticMarkup(
      <ResumeCard {...resume} number={1} title="Journey" imageUrl="/t.jpg" />
    )
    expect(html).toContain('src="/t.jpg')
    expect(html).toContain('Ep. 1 · Journey')
    expect(html).toContain('data-countdown')
  })

  it('NextSeasonCard shows the sequel artwork', () => {
    const html = renderToStaticMarkup(
      <NextSeasonCard
        {...count}
        title="Second"
        waitSeconds={8}
        imageUrl="/p.jpg"
      />
    )
    expect(html).toContain('src="/p.jpg')
  })

  it('NextEpisodeCard draws the line only while it counts down', () => {
    const card = (isAuto: boolean) =>
      renderToStaticMarkup(
        <NextEpisodeCard {...count} title="Two" number={2} isAuto={isAuto} />
      )
    expect(card(true)).toContain('data-countdown')
    expect(card(false)).not.toContain('data-countdown')
  })
})

describe('ChapterEndCard', () => {
  const card = (coverUrl?: string) =>
    renderToStaticMarkup(
      <ChapterEndCard
        chapterNumber={220}
        mangaTitle="Vinland Saga"
        coverUrl={coverUrl}
        onNext={noop}
        onRestart={noop}
      />
    )

  it('shows the volume cover and names the manga', () => {
    const html = card('/c.jpg')
    expect(html).toContain('card-vol')
    expect(html).toContain('src="/c.jpg')
    expect(html).toContain('End of chapter 220 · Vinland Saga')
  })

  it('only calls it the last chapter when the list is known', () => {
    const html = (chapterNumber: number | null, nextNotice?: string) =>
      renderToStaticMarkup(
        <ChapterEndCard
          chapterNumber={chapterNumber}
          nextNotice={nextNotice}
          onNext={noop}
          onRestart={noop}
        />
      )
    expect(html(220)).toContain('This is the last available chapter.')
    expect(html(null)).toContain('The next chapter could not be checked.')
    expect(html(220, 'No 221 in ES')).toContain('No 221 in ES')
  })

  it('draws no book without a cover', () => {
    expect(card()).not.toContain('card-vol')
  })
})

describe('QueueRow', () => {
  it('is a neutral row with the title above its label', () => {
    const html = renderToStaticMarkup(
      <ul>
        <QueueRow
          uid="a"
          title="Cyborg 009"
          label="THEME"
          isCurrent
          onSelect={noop}
        />
      </ul>
    )
    expect(html).toContain('card-row')
    expect(html).toContain('data-state="current"')
    expect(html).toContain('aria-current="true"')
    expect(html.indexOf('Cyborg 009')).toBeLessThan(html.indexOf('THEME'))
  })
})
