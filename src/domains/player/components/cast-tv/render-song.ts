/**
 * Draws the song on the TV.
 *
 * @module domains/player/components/cast-tv/render-song
 */
import type { TvTrack } from '@player/cast/protocol'
import type { TvModel } from '@player/cast/tv-screen'
import type { LyricLine } from '@player/utils/lyric-timing'
import { each, show, source, text } from './dom'
import { lyricWindow } from './lyrics'

/** The "Up now" of a song, on the same screen as what is on its way. */
function renderIntro({ title, artist, label, coverUrl }: TvTrack) {
  text('switch-title', 'Up now')
  text('switch-song', title)
  source('switch-cover', coverUrl)
  source('switch-logo', undefined)
  text('switch-line', [artist, label].filter(Boolean).join(' · '))
  for (const name of ['switch-score', 'switch-facts', 'switch-synopsis'])
    text(name, '')
}

export function renderSong(
  model: TvModel,
  lines: readonly LyricLine[],
  isIntro = false
) {
  const { track, switching } = model
  show('switch', Boolean(switching) || isIntro)
  if (isIntro && track) renderIntro(track)
  if (switching) {
    const { to, title = track?.title, coverUrl = track?.coverUrl } = switching
    text('switch-title', to === 'item' ? 'Up next' : `Switching to ${to}`)
    text('switch-song', title ?? '')
    const { detail } = switching
    source('switch-cover', detail?.posterUrl ?? coverUrl)
    source('switch-logo', detail?.logoUrl)
    text('switch-line', detail?.line ?? '')
    text('switch-score', detail?.score ? `★ ${detail.score.toFixed(2)}` : '')
    text('switch-facts', detail?.facts ?? '')
    text('switch-synopsis', detail?.synopsis ?? '')
  }
  show('song', Boolean(track) && !track?.isVideo)
  if (!track) return
  source('song-backdrop', track.backdropUrl)
  source('song-cover', track.coverUrl)
  text('song-title', track.title)
  text('song-artist', track.artist ?? '')
  text('song-label', track.label ?? '')
  const isSung = model.ui.lyrics && lines.length > 0
  show('lyrics', isSung)
  const chips = [
    'Audio',
    track.next ? 'Auto next' : '',
    isSung ? 'Lyrics on' : 'Lyrics off',
  ]
  let chip = 0
  each('song-chip', (node) => {
    const value = chips[chip++] ?? ''
    node.textContent = value
    node.hidden = !value
  })
  // With lyrics the title goes under the cover to leave them room.
  each('song-head', (node) => {
    node.classList.toggle('flex-col', isSung)
    node.classList.toggle('items-start', isSung)
    node.classList.toggle('items-center', !isSung)
    node.classList.toggle('gap-2', isSung)
    node.classList.toggle('gap-6', !isSung)
  })
  each('song-about', (node) => {
    node.classList.toggle('w-56', isSung)
    node.classList.toggle('w-72', !isSung)
  })
  if (!isSung) return
  const shown = lyricWindow(lines, model.position)
  let slot = 0
  each('lyric', (node) => {
    const line = shown[slot++]
    node.textContent = line?.text ?? ''
    node.classList.toggle('text-brand-500', Boolean(line?.isActive))
    node.classList.toggle('font-bold', Boolean(line?.isActive))
    node.classList.toggle('text-neutral-400', !line?.isActive)
  })
}
