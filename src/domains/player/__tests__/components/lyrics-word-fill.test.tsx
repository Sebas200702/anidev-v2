// @vitest-environment happy-dom
/**
 * Word markup and the karaoke painter of the active lyric line.
 *
 * @module domains/player/__tests__/components/lyrics-word-fill
 */
import { LyricsLine } from '@player/components/LyricsStage/LyricsLine'
import {
  collectKaraoke,
  paintKaraoke,
} from '@player/components/LyricsStage/karaoke-paint'
import { lyricLinesFixture } from '@player/fixtures'
import type { LineSyncPlan } from '@player/utils/lyric-timing'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

const wordPlan: LineSyncPlan = {
  mode: 'word',
  score: 1,
  words: [
    { text: 'Sample', startMs: 17_000, endMs: 17_800 },
    { text: 'words', startMs: 17_900, endMs: 18_600 },
  ],
}

const render = (index: number, state: 'active' | 'next', plan?: LineSyncPlan) =>
  renderToStaticMarkup(
    <LyricsLine
      lines={lyricLinesFixture}
      index={index}
      state={state}
      plan={plan}
      layers={['original']}
    />
  )

describe('LyricsLine word fill', () => {
  it('renders no word spans without a word plan (line sync default)', () => {
    const html = render(1, 'active')
    expect(html).not.toContain('data-lyric-word')
    expect(html).not.toContain('data-lyric-syl')
    expect(html).toContain('Línea activa de ejemplo')
  })

  it('renders one fill span per word, never syllables or letters', () => {
    const html = render(4, 'active', wordPlan)
    expect(html).toContain('data-start="17000"')
    expect(html).toContain('lyric-word lyric-fill')
    expect(html).not.toContain('data-lyric-syl')
    expect(html).not.toContain('data-lyric-letter')
  })

  it('keeps word spans only on the active line', () => {
    expect(render(4, 'next', wordPlan)).not.toContain('data-lyric-word')
  })
})

describe('paintKaraoke', () => {
  const mount = () => {
    const root = document.createElement('div')
    root.innerHTML = `
      <span data-lyric-word data-state="future" data-start="0" data-end="1000"></span>
      <span data-lyric-word data-state="future" data-start="1000" data-end="2000"></span>
      <span data-lyric-word data-state="future" data-start="2000" data-end="3000"></span>`
    return collectKaraoke(root)
  }
  const values = (track: ReturnType<typeof mount>) =>
    track.words.map((w) => w.element.style.getPropertyValue('--p'))

  it('fills past words, sweeps one, leaves the future empty', () => {
    const track = mount()
    paintKaraoke(track, 1500, false)
    expect(values(track)).toEqual(['100.0%', '50.0%', '0.0%'])
    expect(track.words.map((w) => w.element.dataset.state)).toEqual([
      'past',
      'active',
      'future',
    ])
  })

  it('only rewrites words near the cursor on later frames', () => {
    const track = mount()
    paintKaraoke(track, 100, false)
    track.words[2].element.style.setProperty('--p', 'sentinel')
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
      'future',
    ])
  })
})
