// @vitest-environment happy-dom
/**
 * Syllable markup and the karaoke painter of the active lyric line.
 *
 * @module domains/player/__tests__/components/lyrics-syllables
 */
import { LyricsLine } from '@player/components/LyricsStage/LyricsLine'
import {
  collectKaraoke,
  paintKaraoke,
} from '@player/components/LyricsStage/karaoke-paint'
import { lyricLinesFixture } from '@player/fixtures'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

const render = (index: number, state: 'active' | 'next') =>
  renderToStaticMarkup(
    <LyricsLine
      lines={lyricLinesFixture}
      index={index}
      state={state}
      layers={['original']}
    />
  )

describe('LyricsLine syllables', () => {
  it('renders syllable spans only for the active line', () => {
    expect(render(1, 'active')).toContain('data-lyric-syl')
    expect(render(1, 'next')).not.toContain('data-lyric-syl')
  })

  it('lets every syllable move, filling only the ones without letters', () => {
    const html = render(1, 'active')
    expect(html).toContain('lyric-syl lyric-fill')
    expect(render(4, 'active')).toContain('class="lyric-syl"')
  })

  it('uses real word timing and splits a held syllable into letters', () => {
    const html = render(4, 'active')
    expect(html).toContain('data-start="19500"')
    expect(html).toContain('data-lyric-letter')
  })
})

describe('paintKaraoke', () => {
  const mount = () => {
    const root = document.createElement('div')
    root.innerHTML = `
      <span data-lyric-word data-state="future" data-start="0" data-end="1000">
        <span data-lyric-syl data-state="future" data-start="0" data-end="500"></span>
        <span data-lyric-syl data-state="future" data-start="500" data-end="1000"></span>
      </span>
      <span data-lyric-word data-state="future" data-start="1000" data-end="2000">
        <span data-lyric-syl data-state="future" data-start="1000" data-end="2000"></span>
      </span>`
    return collectKaraoke(root)
  }
  const values = (track: ReturnType<typeof mount>) =>
    track.syllables.map((s) => s.element.style.getPropertyValue('--p'))

  it('fills past syllables, sweeps one, leaves the future empty', () => {
    const track = mount()
    paintKaraoke(track, 750, false)
    expect(values(track)).toEqual(['100.0%', '50.0%', '0.0%'])
    expect(track.words.map((w) => w.element.dataset.state)).toEqual([
      'active',
      'future',
    ])
  })

  it('sets syllable states and the lift only on the sung one', () => {
    const track = mount()
    paintKaraoke(track, 750, false)
    expect(track.syllables.map((s) => s.element.dataset.state)).toEqual([
      'past',
      'active',
      'future',
    ])
    const lift = track.syllables.map((s) =>
      s.element.style.getPropertyValue('--k')
    )
    expect(lift).toEqual(['0.000', '1.000', '0.000'])
    paintKaraoke(track, 1500, false)
    expect(track.syllables[1].element.dataset.state).toBe('past')
    expect(track.syllables[1].element.style.getPropertyValue('--k')).toBe(
      '0.000'
    )
  })

  it('only rewrites syllables near the cursor on later frames', () => {
    const track = mount()
    paintKaraoke(track, 100, false)
    track.syllables[2].element.style.setProperty('--p', 'sentinel')
    paintKaraoke(track, 200, false)
    expect(values(track)[2]).toBe('sentinel')
  })

  it('reduced motion changes only the word state', () => {
    const track = mount()
    paintKaraoke(track, 1500, true)
    expect(values(track)).toEqual(['', '', ''])
    expect(track.words.map((w) => w.element.dataset.state)).toEqual([
      'past',
      'active',
    ])
  })
})
